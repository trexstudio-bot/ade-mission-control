import { ROUTE_TO_LEGACY_TIER } from './bot_memory.mjs';
import { VALID_BOT_MODELS, isAllowedModelId } from './bots.mjs';
import {
  safeExec,
  sanitizeUntrustedText,
  validateLocalLsAddress,
} from './security.mjs';

export const ALLOWED_MODELS = new Set(VALID_BOT_MODELS);

function inferFallbackTier(modelId) {
  if (/neon|carbon|pro|opus/i.test(modelId)) return 'pro';
  if (/hydrogen|lite/i.test(modelId)) return 'flash_lite';
  return 'flash';
}

export function resolveConversationServiceModel(rawModel) {
  const normalized = typeof rawModel === 'string' ? rawModel.trim().toLowerCase() : '';
  if (!isAllowedModelId(normalized)) return { model: 'flash', requestedModel: normalized || 'flash', isAlias: false };
  if (Object.hasOwn(ROUTE_TO_LEGACY_TIER, normalized)) {
    return { model: ROUTE_TO_LEGACY_TIER[normalized], requestedModel: normalized, isAlias: true };
  }
  return { model: normalized, requestedModel: normalized, isAlias: false };
}

function getLsConnection() {
  const addr = validateLocalLsAddress(process.env.ANTIGRAVITY_LS_ADDRESS);
  const csrf = String(process.env.ANTIGRAVITY_CSRF_TOKEN || '').trim();
  if (!addr || !csrf) return null;
  return {
    baseUrl: `http://${addr}`,
    csrf,
    projectId: String(process.env.ANTIGRAVITY_PROJECT_ID || '').trim(),
  };
}

async function callConversationService(method, body = {}) {
  const conn = getLsConnection();
  if (!conn) return { ok: false, reason: 'missing_ls_env' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${conn.baseUrl}/product.v1.ConversationService/${method}`, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
        'x-antigravity-csrf-token': conn.csrf,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = sanitizeUntrustedText(await res.text(), 240);
      } catch {
        detail = '';
      }
      return { ok: false, reason: `http_${res.status}`, detail };
    }
    const json = await res.json();
    return { ok: true, data: json };
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' ? 'timeout' : 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

function parseAgyConversationsCliOutput(raw) {
  const sessions = [];
  const lines = String(raw || '').split(/\r?\n/);
  const uuidRe = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

  for (const rawLine of lines) {
    const line = sanitizeUntrustedText(rawLine, 300).trim();
    if (!line) continue;
    const m = line.match(uuidRe);
    if (!m) continue;
    const id = m[1];
    const rest = line.replace(id, '').trim().replace(/\s{2,}/g, ' | ');
    sessions.push({
      id,
      title: rest || `會話 ${id.slice(0, 8)}`,
      runState: 'RUN_STATE_UNKNOWN',
      updateTime: '',
      tags: [],
      source: 'agy_cli',
    });
  }
  return sessions;
}

export async function listSessions({ limit = 15 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 50);

  const rpc = await callConversationService('ListConversations', {
    pageSize: safeLimit,
    includeArchived: false,
  });

  if (rpc.ok && Array.isArray(rpc.data?.conversations)) {
    const sessions = rpc.data.conversations.map((c) => ({
      id: String(c.id || ''),
      title: sanitizeUntrustedText(c.annotations?.title || c.state?.summary || `會話 ${String(c.id || '').slice(0, 8)}`, 160),
      runState: String(c.state?.runState || 'RUN_STATE_IDLE'),
      updateTime: String(c.state?.updateTime || c.metadata?.createTime || ''),
      tags: Array.isArray(c.annotations?.tags) && c.annotations.tags.length > 0
        ? c.annotations.tags
        : Array.isArray(c.metadata?.tags)
          ? c.metadata.tags
          : [],
      pinned: Boolean(c.annotations?.pinned),
      projectId: String(c.metadata?.projectId || ''),
      source: 'conversation_service',
    }));

    return {
      ok: true,
      source: 'conversation_service',
      canLaunchDirect: true,
      sessions,
      runningCount: sessions.filter((s) => s.runState === 'RUN_STATE_RUNNING').length,
      note: '已連線 Antigravity ConversationService 即時監控',
    };
  }

  const cli = safeExec('agy', ['conversations', 'list', '--limit', String(safeLimit), '--sort', 'age'], {
    timeout: 6000,
  });
  if (cli.ok) {
    const sessions = parseAgyConversationsCliOutput(cli.stdout);
    return {
      ok: true,
      source: 'agy_cli',
      canLaunchDirect: false,
      sessions,
      runningCount: 0,
      note: '使用 agy CLI 唯讀清單（背景派單將經 MCP App 原生背景對話能力啟動）',
    };
  }

  return {
    ok: false,
    source: 'unavailable',
    canLaunchDirect: false,
    sessions: [],
    runningCount: 0,
    note: '未偵測到 ConversationService 或 agy CLI（仍可用 MCP App 原生背景對話派單或複製指令）',
  };
}

export async function launchBackgroundSession({ title = '', prompt = '', model = 'flash', tags = ['ade'] } = {}) {
  const cleanPrompt = sanitizeUntrustedText(prompt, 16000).trim();
  if (!cleanPrompt) {
    throw new Error('派單 Prompt 不能為空');
  }
  const { model: initialModel, requestedModel, isAlias } = resolveConversationServiceModel(model);
  const safeTitle = sanitizeUntrustedText(title || 'ADE Bot 任務', 120).trim();
  const safeTags = (Array.isArray(tags) ? tags : ['ade'])
    .map((t) => sanitizeUntrustedText(t, 32).trim())
    .filter(Boolean)
    .slice(0, 6);

  const conn = getLsConnection();
  if (!conn) {
    return {
      ok: false,
      mode: 'use_host_send_message',
      reason: 'MCP 伺服器未注入 ConversationService 環境變數，請由前端改用原生背景對話派單',
    };
  }

  let usedModel = initialModel;
  let fallbackUsed = false;
  const payload = {
    title: safeTitle,
    model: usedModel,
    tags: safeTags.length ? safeTags : ['ade'],
    prompt: [{ text: cleanPrompt }],
  };
  if (conn.projectId) {
    payload.projectId = conn.projectId;
  }

  let rpc = await callConversationService('CreateConversation', payload);
  // If an account-specific native model ID is rejected by the LS, retry once with the safe tier alias.
  if (
    !rpc.ok &&
    rpc.reason === 'http_400' &&
    !isAlias &&
    /unknown model/i.test(rpc.detail || '')
  ) {
    const tierFallback = inferFallbackTier(requestedModel);
    if (tierFallback !== usedModel) {
      usedModel = tierFallback;
      fallbackUsed = true;
      rpc = await callConversationService('CreateConversation', { ...payload, model: usedModel });
    }
  }
  if (!rpc.ok || !rpc.data?.conversation?.id) {
    return {
      ok: false,
      mode: 'use_host_send_message',
      reason: `ConversationService 建立會話失敗（${rpc.reason || 'unknown'}）`,
    };
  }

  return {
    ok: true,
    mode: 'conversation_service',
    conversationId: String(rpc.data.conversation.id),
    title: safeTitle,
    model: usedModel,
    requestedModel,
    ...(fallbackUsed ? { fallbackUsed: true } : {}),
  };
}

export async function annotateSession(conversationId, annotations = {}) {
  const id = sanitizeUntrustedText(conversationId || '', 120).trim();
  if (!id) return { ok: false, reason: 'missing_conversation_id' };

  const clean = {};
  if (annotations.title !== undefined) clean.title = sanitizeUntrustedText(annotations.title, 120);
  if (annotations.archived !== undefined) clean.archived = Boolean(annotations.archived);
  if (annotations.pinned !== undefined) clean.pinned = Boolean(annotations.pinned);
  if (Array.isArray(annotations.tags) && annotations.tags.length > 0) {
    clean.tags = annotations.tags.map((t) => sanitizeUntrustedText(t, 32).trim()).filter(Boolean).slice(0, 8);
  }
  if (Object.keys(clean).length === 0) return { ok: false, reason: 'empty_annotations' };

  return callConversationService('UpdateConversation', {
    conversationId: id,
    annotations: clean,
  });
}
