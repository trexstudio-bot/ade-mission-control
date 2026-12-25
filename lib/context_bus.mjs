import crypto from 'node:crypto';
import path from 'node:path';
import { estimateTokens } from './bot_memory.mjs';
import {
  normalizeComparePath,
  readJsonStrict,
  sanitizeUntrustedText,
  withFileLock,
  writeJsonAtomic,
} from './security.mjs';

const MAX_HANDOFFS_PER_WORKSPACE = 30;
const MAX_DIGEST_SUMMARY_CHARS = 900;
const MAX_DIGEST_INTERFACES_CHARS = 700;
const MAX_HANDOFF_SUMMARY_CHARS = 280;
const MAX_HANDOFF_NEXT_CHARS = 200;
const MAX_HANDOFF_TOKENS = 350;
const DEFAULT_AUTOPILOT_MAX_LOOPS = 2;

function busPath(dataDir) {
  return path.join(dataDir, 'context_bus.json');
}

function defaultWorkspaceEntry(workspace) {
  return {
    workspace,
    mainGoal: {
      id: '',
      title: '',
      notes: '',
      scopePaths: [],
      focusLock: true,
      bossPaused: false,
      pauseReason: '',
      updatedAt: '',
    },
    repoDigest: {
      summary: '',
      keyInterfaces: '',
      updatedBy: '',
      updatedAt: '',
    },
    autopilot: {
      enabled: false,
      relayTarget: 'qa',
      maxAutoLoops: DEFAULT_AUTOPILOT_MAX_LOOPS,
      autoRelaysTriggered: 0,
      autoBouncesTriggered: 0,
      loopPausesTriggered: 0,
    },
    handoffs: [],
    metrics: {
      sharedDigestHits: 0,
      compactHandoffs: 0,
      estTokensSaved: 0,
      tierRoutedTasks: 0,
      emptyMovementsBlocked: 0,
      prematureClosesBlocked: 0,
    },
  };
}

function loadBus(dataDir) {
  const raw = readJsonStrict(busPath(dataDir), null);
  if (raw && typeof raw === 'object' && raw.workspaces && typeof raw.workspaces === 'object') {
    return { version: 3, workspaces: raw.workspaces };
  }
  return { version: 3, workspaces: {} };
}

function saveBus(dataDir, bus) {
  writeJsonAtomic(busPath(dataDir), {
    version: 3,
    updatedAt: new Date().toISOString(),
    workspaces: bus.workspaces,
  });
}

function ensureEntry(bus, workspace) {
  const key = normalizeComparePath(workspace);
  const existing = bus.workspaces[key];
  if (existing && typeof existing === 'object') {
    const def = defaultWorkspaceEntry(workspace);
    return {
      key,
      entry: {
        ...def,
        ...existing,
        workspace,
        mainGoal: { ...def.mainGoal, ...(existing.mainGoal || {}) },
        repoDigest: { ...def.repoDigest, ...(existing.repoDigest || {}) },
        autopilot: { ...def.autopilot, ...(existing.autopilot || {}) },
        handoffs: Array.isArray(existing.handoffs) ? existing.handoffs : [],
        metrics: { ...def.metrics, ...(existing.metrics || {}) },
      },
    };
  }
  const entry = defaultWorkspaceEntry(workspace);
  bus.workspaces[key] = entry;
  return { key, entry };
}

export function getWorkspaceBus(dataDir, workspace) {
  if (!workspace) return defaultWorkspaceEntry('');
  const bus = loadBus(dataDir);
  const { entry } = ensureEntry(bus, workspace);
  return entry;
}

export function setMainGoal(dataDir, workspace, input = {}) {
  if (!workspace) throw new Error('必須指定工作區路徑');
  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);
    const now = new Date().toISOString();

    const nextTitle =
      input.title !== undefined
        ? sanitizeUntrustedText(input.title, 180).trim()
        : entry.mainGoal.title;

    if (input.title !== undefined && !nextTitle) {
      throw new Error('主線目標標題不能為空');
    }

    const scopeRaw = input.scopePaths;
    let scopePaths = entry.mainGoal.scopePaths;
    if (scopeRaw !== undefined) {
      const list = Array.isArray(scopeRaw)
        ? scopeRaw
        : typeof scopeRaw === 'string'
          ? scopeRaw.split(/[\n,]/)
          : [];
      scopePaths = list
        .map((s) => String(s || '').trim().replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, ''))
        .filter((s) => s && !s.split('/').includes('..'))
        .slice(0, 12);
    }

    const goalChanged = nextTitle && nextTitle !== entry.mainGoal.title;
    entry.mainGoal = {
      id: goalChanged || !entry.mainGoal.id ? `M-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : entry.mainGoal.id,
      title: nextTitle,
      notes: input.notes !== undefined ? sanitizeUntrustedText(input.notes, 800).trim() : entry.mainGoal.notes,
      scopePaths,
      focusLock: input.focusLock !== undefined ? Boolean(input.focusLock) : entry.mainGoal.focusLock,
      bossPaused: input.bossPaused !== undefined ? Boolean(input.bossPaused) : entry.mainGoal.bossPaused,
      pauseReason: input.bossPaused === false ? '' : input.pauseReason !== undefined ? sanitizeUntrustedText(input.pauseReason, 200) : entry.mainGoal.pauseReason,
      updatedAt: now,
    };

    if (input.repoDigestSummary !== undefined || input.repoDigestInterfaces !== undefined) {
      entry.repoDigest = {
        summary:
          input.repoDigestSummary !== undefined
            ? sanitizeUntrustedText(input.repoDigestSummary, MAX_DIGEST_SUMMARY_CHARS).trim()
            : entry.repoDigest.summary,
        keyInterfaces:
          input.repoDigestInterfaces !== undefined
            ? sanitizeUntrustedText(input.repoDigestInterfaces, MAX_DIGEST_INTERFACES_CHARS).trim()
            : entry.repoDigest.keyInterfaces,
        updatedBy: sanitizeUntrustedText(input.updatedBy || 'boss', 40),
        updatedAt: now,
      };
    }

    if (input.autopilotEnabled !== undefined || input.autopilotTarget !== undefined || input.autopilotMaxLoops !== undefined) {
      const rawTarget = String(input.autopilotTarget ?? entry.autopilot.relayTarget ?? 'qa').trim().toLowerCase();
      const relayTarget = rawTarget === 'redteam' || rawTarget === 'red_team' || rawTarget === 'red-team' ? 'redteam' : 'qa';
      const rawLoops = input.autopilotMaxLoops !== undefined ? Number(input.autopilotMaxLoops) : entry.autopilot.maxAutoLoops;
      const maxAutoLoops = Number.isFinite(rawLoops)
        ? Math.min(Math.max(Math.trunc(rawLoops), 1), 4)
        : DEFAULT_AUTOPILOT_MAX_LOOPS;
      entry.autopilot = {
        ...entry.autopilot,
        enabled: input.autopilotEnabled !== undefined ? Boolean(input.autopilotEnabled) : Boolean(entry.autopilot.enabled),
        relayTarget,
        maxAutoLoops,
      };
    }

    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return { ok: true, bus: entry };
  });
}

export function setBossPauseAll(dataDir, workspace, paused, reason = '') {
  if (!workspace) throw new Error('必須指定工作區路徑');
  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);
    entry.mainGoal.bossPaused = Boolean(paused);
    entry.mainGoal.pauseReason = paused ? sanitizeUntrustedText(reason || '老細啟動全域緊急煞停', 200) : '';
    entry.mainGoal.updatedAt = new Date().toISOString();
    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return { ok: true, bossPaused: entry.mainGoal.bossPaused, bus: entry };
  });
}

export function updateRepoDigest(dataDir, workspace, { summary, keyInterfaces, updatedBy = 'boss' } = {}) {
  if (!workspace) throw new Error('必須指定工作區路徑');
  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);
    entry.repoDigest = {
      summary: summary !== undefined ? sanitizeUntrustedText(summary, MAX_DIGEST_SUMMARY_CHARS).trim() : entry.repoDigest.summary,
      keyInterfaces:
        keyInterfaces !== undefined
          ? sanitizeUntrustedText(keyInterfaces, MAX_DIGEST_INTERFACES_CHARS).trim()
          : entry.repoDigest.keyInterfaces,
      updatedBy: sanitizeUntrustedText(updatedBy, 40),
      updatedAt: new Date().toISOString(),
    };
    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return { ok: true, repoDigest: entry.repoDigest };
  });
}

function clipClean(input, maxLen) {
  const clean = sanitizeUntrustedText(String(input ?? ''), 0).trim();
  return maxLen > 0 && clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

export function publishHandoff(dataDir, workspace, input = {}) {
  if (!workspace) throw new Error('必須指定工作區路徑');
  const summary = clipClean(input.summary || '', MAX_HANDOFF_SUMMARY_CHARS);
  if (!summary) throw new Error('交接摘要不能為空');

  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);
    if (entry.mainGoal?.bossPaused && !input.allowWhilePaused) {
      throw new Error('全域煞停生效中（Boss Emergency Stop），暫停發布新交接包，請先解除全域煞停');
    }

    const changedFiles = (Array.isArray(input.changedFiles) ? input.changedFiles : [])
      .map((f) => clipClean(f, 140))
      .filter(Boolean)
      .slice(0, 12);
    const blockers = (Array.isArray(input.blockers) ? input.blockers : [])
      .map((b) => clipClean(b, 140))
      .filter(Boolean)
      .slice(0, 6);

    const handoff = {
      id: `H-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      fromTaskId: clipClean(input.fromTaskId || '', 32),
      fromRole: clipClean(input.fromRole || 'coder', 24),
      toRole: clipClean(input.toRole || 'redteam', 24),
      toTaskId: clipClean(input.toTaskId || '', 32),
      summary,
      changedFiles,
      verifyRef: clipClean(input.verifyRef || '', 96),
      blockers,
      nextAction: clipClean(input.nextAction || '', MAX_HANDOFF_NEXT_CHARS),
      createdAt: new Date().toISOString(),
    };

    // Real serialized-JSON <=350-token budget enforcement (CJK weighted via estimateTokens!)
    const estTokensFor = (obj) => Math.max(25, estimateTokens(JSON.stringify(obj)));
    let guard = 0;
    while (estTokensFor(handoff) > MAX_HANDOFF_TOKENS && guard < 40) {
      guard += 1;
      if (handoff.changedFiles.length > 0) {
        handoff.changedFiles.pop();
      } else if (handoff.blockers.length > 0) {
        handoff.blockers.pop();
      } else if (handoff.verifyRef.length > 32) {
        handoff.verifyRef = handoff.verifyRef.slice(0, 32);
      } else if (handoff.nextAction.length > 0) {
        handoff.nextAction = handoff.nextAction.length > 48 ? handoff.nextAction.slice(0, 48) : '';
      } else if (handoff.verifyRef.length > 0) {
        handoff.verifyRef = '';
      } else if (handoff.summary.length > 24) {
        handoff.summary = handoff.summary.slice(0, Math.max(24, handoff.summary.length - 24));
      } else {
        break;
      }
    }
    const realEstTokens = estTokensFor(handoff);
    if (realEstTokens > MAX_HANDOFF_TOKENS) {
      throw new Error(`交接包壓縮後仍超過 ${MAX_HANDOFF_TOKENS} tokens 上限（${realEstTokens}）`);
    }
    handoff.estTokens = realEstTokens;

    entry.handoffs.unshift(handoff);
    if (entry.handoffs.length > MAX_HANDOFFS_PER_WORKSPACE) {
      entry.handoffs = entry.handoffs.slice(0, MAX_HANDOFFS_PER_WORKSPACE);
    }

    entry.metrics.compactHandoffs += 1;
    entry.metrics.estTokensSaved += Math.max(0, 2400 - handoff.estTokens);

    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return { ok: true, handoff, metrics: entry.metrics };
  });
}

export function getHandoff(dataDir, workspace, handoffId) {
  if (!workspace || !handoffId) return null;
  const entry = getWorkspaceBus(dataDir, workspace);
  return entry.handoffs.find((h) => h.id === handoffId) || null;
}

export function recordOptimizationEvent(dataDir, workspace, eventType, count = 1) {
  if (!workspace) return null;
  const safeCount = Math.max(1, Math.min(100, Math.trunc(Number(count) || 1)));
  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);

    if (eventType === 'shared_digest_hit') {
      entry.metrics.sharedDigestHits += safeCount;
      entry.metrics.estTokensSaved += safeCount * 1500;
    } else if (eventType === 'tier_routed') {
      entry.metrics.tierRoutedTasks += safeCount;
      entry.metrics.estTokensSaved += safeCount * 1200;
    } else if (eventType === 'empty_movement_blocked') {
      entry.metrics.emptyMovementsBlocked += safeCount;
      entry.metrics.estTokensSaved += safeCount * 3500;
    } else if (eventType === 'premature_close_blocked') {
      entry.metrics.prematureClosesBlocked += safeCount;
    }

    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return entry.metrics;
  });
}

export function recordAutopilotEvent(dataDir, workspace, eventType) {
  if (!workspace) return null;
  return withFileLock(busPath(dataDir), () => {
    const bus = loadBus(dataDir);
    const { key, entry } = ensureEntry(bus, workspace);
    if (eventType === 'relay') entry.autopilot.autoRelaysTriggered += 1;
    else if (eventType === 'bounce') entry.autopilot.autoBouncesTriggered += 1;
    else if (eventType === 'loop_pause') entry.autopilot.loopPausesTriggered += 1;
    bus.workspaces[key] = entry;
    saveBus(dataDir, bus);
    return entry.autopilot;
  });
}
