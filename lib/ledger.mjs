import crypto from 'node:crypto';
import path from 'node:path';
import {
  getCustomBot,
  getTaskBotBindings,
  listBotLessons,
} from './bot_memory.mjs';
import {
  BOT_ROLE_MAP,
  VALID_BOT_MODELS,
  VALID_BOT_ROLES,
  buildDefaultChecklist,
  compileBotPrompt,
  normalizeBotRole,
} from './bots.mjs';
import {
  getWorkspaceBus,
  publishHandoff,
  recordAutopilotEvent,
  recordOptimizationEvent,
} from './context_bus.mjs';
import {
  normalizeComparePath,
  readJsonStrict,
  sanitizeUntrustedText,
  scanSensitivePaths,
  shortHash,
  withFileLock,
  writeJsonAtomic,
} from './security.mjs';

export const TASK_STATUSES = [
  'queued',
  'scoped',
  'running',
  'verified',
  'blind_reviewed',
  'draft_pr_ready',
  'merged',
  'aborted',
];

export const CONTROL_STATES = new Set(['active', 'paused', 'recalled', 'completed', 'terminated']);
export const ACTIVE_OWNERSHIP_STATUSES = new Set(['scoped', 'running', 'verified', 'blind_reviewed']);
export const TERMINAL_STATUSES = new Set(['merged', 'aborted']);
export const BOT_ROLES = VALID_BOT_ROLES;
export const BOT_MODELS = VALID_BOT_MODELS;

export const ALLOWED_TRANSITIONS = {
  queued: ['scoped', 'running', 'aborted'],
  scoped: ['running', 'queued', 'aborted'],
  running: ['verified', 'queued', 'running', 'aborted'],
  verified: ['blind_reviewed', 'running', 'draft_pr_ready', 'aborted'],
  blind_reviewed: ['draft_pr_ready', 'running', 'aborted'],
  draft_pr_ready: ['merged', 'running', 'aborted'],
  merged: [],
  aborted: ['queued'],
};

const PR_URL_RE = /^https:\/\/[^\s/]+\/[^\s]+\/(?:pull|pulls|merge_requests)\/\d+(?:[/?#][^\s]*)?$/i;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_MAX_NO_PROGRESS = 2;
const DEFAULT_MAX_STEPS = 12;
const DEFAULT_MAX_AUTO_LOOPS = 2;
const CASE_INSENSITIVE_FS = process.platform === 'win32' || process.platform === 'darwin';

function ledgerPath(dataDir) {
  return path.join(dataDir, 'ledger.json');
}

function hydrateTask(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const controlState = CONTROL_STATES.has(raw.controlState)
    ? raw.controlState
    : raw.status === 'merged'
      ? 'completed'
      : raw.status === 'aborted'
        ? 'terminated'
        : 'active';
  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist
        .filter((it) => it && typeof it === 'object' && String(it.text || '').trim())
        .map((it) => ({
          id: String(it.id || `J-${crypto.randomBytes(2).toString('hex').toUpperCase()}`),
          text: sanitizeUntrustedText(it.text, 200).trim(),
          done: Boolean(it.done),
          everDone: Boolean(it.everDone || it.done),
          evidence: sanitizeUntrustedText(it.evidence || '', 240).trim(),
          updatedAt: String(it.updatedAt || raw.updatedAt || ''),
        }))
    : [];
  const ig = raw.idleGuard && typeof raw.idleGuard === 'object' ? raw.idleGuard : {};
  const idleGuard = {
    maxNoProgress: Math.min(Math.max(Number(ig.maxNoProgress) || DEFAULT_MAX_NO_PROGRESS, 1), 6),
    noProgressStreak: Math.max(0, Number(ig.noProgressStreak) || 0),
    lastFingerprint: String(ig.lastFingerprint || ''),
    lastErrorSig: String(ig.lastErrorSig || ''),
    stepCount: Math.max(0, Number(ig.stepCount) || 0),
    maxSteps: Math.min(Math.max(Number(ig.maxSteps) || DEFAULT_MAX_STEPS, 3), 40),
    emptyMovementsBlocked: Math.max(0, Number(ig.emptyMovementsBlocked) || 0),
  };

  const ar = raw.autoRelay && typeof raw.autoRelay === 'object' ? raw.autoRelay : {};
  const autoRelay = {
    loopCount: Math.max(0, Number(ar.loopCount) || 0),
    maxAutoLoops: Math.min(Math.max(Number(ar.maxAutoLoops) || DEFAULT_MAX_AUTO_LOOPS, 1), 4),
    lastRelayedHead: String(ar.lastRelayedHead || ''),
    lastRelayedRole: String(ar.lastRelayedRole || ''),
    lastRelayTaskId: String(ar.lastRelayTaskId || ''),
    lastBounceHandoffId: String(ar.lastBounceHandoffId || ''),
    bouncedFromRole: String(ar.bouncedFromRole || ''),
  };

  return {
    ...raw,
    missionId: String(raw.missionId || ''),
    parentTaskId: String(raw.parentTaskId || ''),
    handoffId: String(raw.handoffId || ''),
    reviewTargetLane: String(raw.reviewTargetLane || ''),
    bossHint: sanitizeUntrustedText(raw.bossHint || '', 400),
    controlState,
    pauseReason: sanitizeUntrustedText(raw.pauseReason || '', 120),
    checklist,
    idleGuard,
    autoRelay,
  };
}

function loadLedger(dataDir) {
  const raw = readJsonStrict(ledgerPath(dataDir), null);
  if (raw && typeof raw === 'object' && Array.isArray(raw.tasks)) {
    return { version: 3, tasks: raw.tasks.map(hydrateTask) };
  }
  return { version: 3, tasks: [] };
}

function saveLedger(dataDir, ledger) {
  writeJsonAtomic(ledgerPath(dataDir), {
    version: 3,
    updatedAt: new Date().toISOString(),
    tasks: ledger.tasks,
  });
}

export function normalizeChecklist(input, { allowDone = false, existingItems = [] } = {}) {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(/\r?\n/)
      : [];
  const existingMap = new Map(
    (Array.isArray(existingItems) ? existingItems : []).map((it) => [it.id, it])
  );
  const now = new Date().toISOString();
  const out = [];
  for (const item of rawList) {
    if (out.length >= 20) break;
    if (typeof item === 'string') {
      const text = sanitizeUntrustedText(item.replace(/^[-*•\d.)\s]+/, ''), 200).trim();
      if (!text) continue;
      out.push({
        id: `J-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        text,
        done: false,
        everDone: false,
        evidence: '',
        updatedAt: now,
      });
    } else if (item && typeof item === 'object') {
      const text = sanitizeUntrustedText(item.text || '', 200).trim();
      if (!text) continue;
      const matched = item.id ? existingMap.get(String(item.id)) : null;
      // Never allow forging done:true on new/unmatched checklist items during upsert or redirect
      const done = matched ? Boolean(matched.done) : allowDone ? Boolean(item.done) : false;
      const everDone = matched ? Boolean(matched.everDone || matched.done) : allowDone ? Boolean(item.everDone || done) : false;
      out.push({
        id: matched ? matched.id : `J-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        text,
        done,
        everDone,
        evidence: matched ? matched.evidence : '',
        updatedAt: matched ? matched.updatedAt : now,
      });
    }
  }
  return out;
}

export function getIncompleteChecklist(task) {
  const list = Array.isArray(task?.checklist) ? task.checklist : [];
  return list.filter((it) => !it.done);
}

export function checklistSignature(task) {
  // Hash monotonic `everDone` so toggling done<->undone repeatedly cannot oscillate the Anti-Spin fingerprint
  const list = Array.isArray(task?.checklist) ? task.checklist : [];
  return list.map((it) => `${it.id}:${it.everDone ? '1' : '0'}`).join(',');
}

export function normalizeOwnedFiles(input) {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(/[\n,]/)
      : [];

  const cleaned = [];
  const seen = new Set();
  for (const raw of rawList) {
    let p = String(raw || '')
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\.\/+/, '')
      .replace(/^\/+/, '');
    if (!p || p.split('/').includes('..')) continue;
    p = p.replace(/\/\*\*?$/, '/').replace(/\/{2,}/g, '/');
    const dedupKey = CASE_INSENSITIVE_FS ? p.toLowerCase() : p;
    if (!p || seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    cleaned.push(p);
  }
  return cleaned;
}

function normMatch(p) {
  const clean = String(p || '').replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '');
  return CASE_INSENSITIVE_FS ? clean.toLowerCase() : clean;
}

function stripTrailingSlash(p) {
  return p.endsWith('/') ? p.slice(0, -1) : p;
}

export function patternCoversPath(pattern, filePath) {
  const pat = normMatch(pattern);
  const fp = normMatch(filePath);
  if (!pat || !fp) return false;
  const patBare = stripTrailingSlash(pat);
  const fpBare = stripTrailingSlash(fp);
  if (patBare === fpBare) return true;
  if (pat.endsWith('/')) {
    return fp.startsWith(pat);
  }
  return fp.startsWith(`${pat}/`);
}

export function patternsOverlap(a, b) {
  const na = stripTrailingSlash(normMatch(a));
  const nb = stripTrailingSlash(normMatch(b));
  if (!na || !nb) return false;
  return na === nb || na.startsWith(`${nb}/`) || nb.startsWith(`${na}/`);
}

function detectOwnershipConflictsInLedger(ledger, workspace, ownedFilesInput, excludeTaskId = null) {
  const ownedFiles = normalizeOwnedFiles(ownedFilesInput);
  if (ownedFiles.length === 0) {
    return { hasConflict: false, ownedFiles: [], conflicts: [] };
  }

  const wsKey = normalizeComparePath(workspace);
  const conflicts = [];

  for (const task of ledger.tasks) {
    if (task.id === excludeTaskId) continue;
    if (normalizeComparePath(task.workspace) !== wsKey) continue;
    if (!ACTIVE_OWNERSHIP_STATUSES.has(task.status)) continue;
    if (task.controlState === 'recalled' || task.controlState === 'terminated') continue;
    const otherOwned = normalizeOwnedFiles(task.ownedFiles);
    if (otherOwned.length === 0) continue;

    const overlappingPaths = [];
    for (const mine of ownedFiles) {
      for (const theirs of otherOwned) {
        if (patternsOverlap(mine, theirs)) {
          overlappingPaths.push(`${mine} ↔ ${theirs}`);
        }
      }
    }
    if (overlappingPaths.length > 0) {
      conflicts.push({
        taskId: task.id,
        title: task.title,
        status: task.status,
        branch: task.branch || '',
        overlappingPaths,
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    ownedFiles,
    conflicts,
  };
}

export function checkOwnershipConflicts(dataDir, workspace, ownedFilesInput, excludeTaskId = null) {
  const ledger = loadLedger(dataDir);
  return detectOwnershipConflictsInLedger(ledger, workspace, ownedFilesInput, excludeTaskId);
}

function assertNoOwnershipConflict(ledger, workspace, ownedFiles, excludeTaskId, allowOverlap = false) {
  const report = detectOwnershipConflictsInLedger(ledger, workspace, ownedFiles, excludeTaskId);
  if (report.hasConflict && !allowOverlap) {
    const summary = report.conflicts
      .map((c) => `${c.taskId}「${c.title}」（${c.overlappingPaths.join(', ')}）`)
      .join('；');
    throw new Error(`檔案所有權衝突（Disjoint Ownership 攔截）：${summary}。請改為序列執行或調整 ownedFiles。`);
  }
  return report;
}

function assertFocusScopeAlignment(mainGoal, ownedFiles, { bossOverride = false, readOnly = false } = {}) {
  if (bossOverride || readOnly) return;
  if (!mainGoal || !mainGoal.focusLock) return;
  const scopePaths = normalizeOwnedFiles(mainGoal.scopePaths || []);
  if (scopePaths.length === 0) return;

  if (ownedFiles.length === 0) {
    throw new Error(
      `主線聚焦鎖攔截（Focus Lock）：主線已鎖定範圍（${scopePaths.join(', ')}），禁止以空檔案白名單繞過範圍檢查。`
    );
  }

  const outside = [];
  for (const mine of ownedFiles) {
    const covered = scopePaths.some((scope) => patternCoversPath(scope, mine));
    if (!covered) outside.push(mine);
  }
  if (outside.length > 0) {
    throw new Error(
      `主線聚焦鎖攔截（Focus Lock）：檔案「${outside.join(', ')}」超出老細設定嘅主線範圍（${scopePaths.join(', ')}）。請對齊主線或先經老細更新主線範圍。`
    );
  }
}

export function checkOwnershipViolations(ownedFilesInput, touchedFiles = []) {
  const ownedFiles = normalizeOwnedFiles(ownedFilesInput);
  if (ownedFiles.length === 0) return [];
  const violations = [];
  for (const fp of touchedFiles) {
    const clean = String(fp || '').replace(/\\/g, '/').replace(/^\.\/+/, '').trim();
    if (!clean) continue;
    const covered = ownedFiles.some((pat) => patternCoversPath(pat, clean));
    if (!covered) violations.push(clean);
  }
  return violations;
}

export function isBreakerTripped(task) {
  if (!task || TERMINAL_STATUSES.has(task.status)) return false;
  return (task.retryCount || 0) >= (task.maxRetries || DEFAULT_MAX_RETRIES);
}

export function isSpinPaused(task) {
  if (!task || TERMINAL_STATUSES.has(task.status)) return false;
  return task.controlState === 'paused' && task.pauseReason === 'empty_movement_detected';
}

export function isLoopPaused(task) {
  if (!task || TERMINAL_STATUSES.has(task.status)) return false;
  return task.controlState === 'paused' && task.pauseReason === 'autopilot_loop_limit';
}

export function assertNotBreakerTripped(task) {
  if (isBreakerTripped(task)) {
    throw new Error(
      `熔斷機制觸發（Circuit Breaker）：任務 ${task.id} 已達重試上限（${task.retryCount}/${task.maxRetries}），請先由老細檢視並使用「解鎖重啟」`
    );
  }
  if (isSpinPaused(task)) {
    throw new Error(
      `防空轉煞停攔截（Anti-Spin）：任務 ${task.id} 連續無實質推進（${task.idleGuard?.noProgressStreak || 0}/${task.idleGuard?.maxNoProgress || DEFAULT_MAX_NO_PROGRESS}），已自動暫停省 Token，請由老細補充提示再解鎖`
    );
  }
  if (isLoopPaused(task)) {
    throw new Error(
      `自動接力上限攔截（Autopilot Loop Limit）：任務 ${task.id} 已達自動退回上限（${task.autoRelay?.loopCount || 0}/${task.autoRelay?.maxAutoLoops || DEFAULT_MAX_AUTO_LOOPS}），已暫停待老細補充提示並解鎖`
    );
  }
}

export function assertTaskControllable(dataDir, task) {
  if (!task) return;
  if (TERMINAL_STATUSES.has(task.status)) {
    throw new Error(`任務已終結（${task.id}: ${task.status}），禁止繼續操作`);
  }
  const bus = getWorkspaceBus(dataDir, task.workspace);
  if (bus?.mainGoal?.bossPaused) {
    throw new Error(`全域煞停生效中（Boss Emergency Stop）：${bus.mainGoal.pauseReason || '老細已暫停所有 Bot'}，請先解除全域煞停`);
  }
  if (task.controlState === 'paused') {
    if (task.pauseReason === 'empty_movement_detected' || task.pauseReason === 'autopilot_loop_limit') {
      assertNotBreakerTripped(task);
    }
    throw new Error(`Bot 已被老細暫停（${task.id}）：請先點擊「繼續」或「解鎖重啟」`);
  }
  if (task.controlState === 'recalled') {
    throw new Error(`Bot 已被老細召回交權（${task.id}）：請重新分派或解除召回`);
  }
  if (task.controlState === 'terminated' || task.controlState === 'completed') {
    throw new Error(`Bot 已結束（${task.id}: ${task.controlState}）`);
  }
}

function appendHistory(task, event, detail = '') {
  if (!Array.isArray(task.history)) task.history = [];
  task.history.push({
    at: new Date().toISOString(),
    event,
    status: task.status,
    detail: sanitizeUntrustedText(detail, 300),
  });
  if (task.history.length > 50) {
    task.history = task.history.slice(-50);
  }
}

export function listTasks(dataDir, workspace = '') {
  const ledger = loadLedger(dataDir);
  const wsKey = workspace ? normalizeComparePath(workspace) : '';
  const filtered = wsKey
    ? ledger.tasks.filter((t) => normalizeComparePath(t.workspace) === wsKey)
    : ledger.tasks;
  return [...filtered].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
}

export function getTask(dataDir, taskId) {
  const ledger = loadLedger(dataDir);
  return ledger.tasks.find((t) => t.id === taskId) || null;
}

export function findTaskForLane(dataDir, workspace, worktreePath = '', branch = '') {
  // Match only non-terminal lane-owning tasks (never let read-only review/handoff tasks shadow the lane owner)
  const allActive = listTasks(dataDir, workspace).filter((t) => !TERMINAL_STATUSES.has(t.status));
  const activeOwnersByWt = new Set(
    allActive
      .filter((t) => t.source !== 'handoff' && t.worktreePath)
      .map((t) => normalizeComparePath(t.worktreePath))
  );
  const tasks = allActive.filter((t) => {
    const roleInfo = Object.hasOwn(BOT_ROLE_MAP, t.botRole) ? BOT_ROLE_MAP[t.botRole] : null;
    if (roleInfo?.readOnly) return false;
    if (t.source === 'handoff') {
      if (!t.worktreePath || (roleInfo && !roleInfo.needsLane)) return false;
      if (t.parentTaskId && activeOwnersByWt.has(normalizeComparePath(t.worktreePath))) return false;
    }
    return true;
  });
  const wtKey = worktreePath ? normalizeComparePath(worktreePath) : '';
  if (wtKey) {
    const byPath = tasks.find((t) => t.worktreePath && normalizeComparePath(t.worktreePath) === wtKey);
    if (byPath) return byPath;
  }
  if (branch) {
    const byBranch = tasks.find((t) => t.branch && t.branch === branch);
    if (byBranch) return byBranch;
  }
  return null;
}

export function upsertTask(dataDir, input) {
  if (!input || typeof input !== 'object') {
    throw new Error('任務資料無效');
  }

  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const now = new Date().toISOString();

    let task = input.id ? ledger.tasks.find((t) => t.id === input.id) : null;
    const workspace = input.workspace || task?.workspace;
    if (!workspace) {
      throw new Error('必須指定工作區路徑（workspace）');
    }

    const bus = getWorkspaceBus(dataDir, workspace);
    if (bus?.mainGoal?.bossPaused && !input.allowWhilePaused) {
      throw new Error('老細已啟動全域緊急煞停，暫停建立或修改 Bot 任務；請先解除全域煞停');
    }
    if (task && TERMINAL_STATUSES.has(task.status)) {
      throw new Error(`任務 ${task.id} 已終結（${task.status}），禁止透過 upsert 修改`);
    }

    const botRoleForCheck = task
      ? input.botRole !== undefined
        ? normalizeBotRole(input.botRole) || task.botRole
        : task.botRole
      : normalizeBotRole(input.botRole || '');
    const isSystemRelay = Boolean(input._systemRelay && input.source === 'handoff' && !input.worktreePath);
    const isReadOnlyRole = Boolean(BOT_ROLE_MAP[botRoleForCheck]?.readOnly || isSystemRelay);
    const focusScopePaths = normalizeOwnedFiles(bus?.mainGoal?.scopePaths || []);

    let ownedFiles =
      input.ownedFiles !== undefined ? normalizeOwnedFiles(input.ownedFiles) : task?.ownedFiles || [];

    // On new non-readonly tasks under active Focus Lock with scopePaths, auto-inherit scopePaths if caller left ownedFiles empty
    if (!task && ownedFiles.length === 0 && !isReadOnlyRole && bus?.mainGoal?.focusLock && focusScopePaths.length > 0 && !input.bossOverride) {
      ownedFiles = [...focusScopePaths];
    }

    assertFocusScopeAlignment(bus?.mainGoal, ownedFiles, {
      bossOverride: Boolean(input.bossOverride),
      readOnly: isReadOnlyRole,
    });

    const conflictReport = assertNoOwnershipConflict(
      ledger,
      workspace,
      ownedFiles,
      task?.id || null,
      Boolean(input.allowOverlap || isSystemRelay)
    );

    if (!task) {
      const title = sanitizeUntrustedText(input.title || '', 180).trim();
      if (!title) throw new Error('任務標題不能為空');
      const maxRetries = Math.min(Math.max(Number(input.maxRetries ?? DEFAULT_MAX_RETRIES) || DEFAULT_MAX_RETRIES, 1), 10);
      const botRole = botRoleForCheck;
      const botInfo = Object.hasOwn(BOT_ROLE_MAP, botRole) ? BOT_ROLE_MAP[botRole] : null;
      const defaultModel = botInfo?.modelRoute || botInfo?.tier || 'helium';
      const botModel = VALID_BOT_MODELS.has(String(input.botModel || '')) ? String(input.botModel || '') : defaultModel;
      const maxNoProgress = Math.min(Math.max(Number(input.maxNoProgress ?? DEFAULT_MAX_NO_PROGRESS) || DEFAULT_MAX_NO_PROGRESS, 1), 6);
      const maxSteps = Math.min(Math.max(Number(input.maxSteps ?? DEFAULT_MAX_STEPS) || DEFAULT_MAX_STEPS, 3), 40);

      let checklist = [];
      if (input.checklist !== undefined) {
        checklist = normalizeChecklist(input.checklist);
      } else if (input.useDefaultChecklist !== false && botRole && BOT_ROLE_MAP[botRole]) {
        checklist = normalizeChecklist(buildDefaultChecklist(botRole, title));
      }

      const roleInfo = BOT_ROLE_MAP[botRole];
      const isNonLaneHandoff = Boolean(roleInfo?.readOnly || (input.source === 'handoff' && roleInfo && !roleInfo.needsLane));
      const storedWorktreePath = isNonLaneHandoff ? '' : input.worktreePath ? String(input.worktreePath) : '';
      const storedReviewTargetLane = input.reviewTargetLane
        ? String(input.reviewTargetLane)
        : isNonLaneHandoff && input.worktreePath
          ? String(input.worktreePath)
          : '';

      task = {
        id: `T-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        workspace,
        missionId: sanitizeUntrustedText(input.missionId || bus?.mainGoal?.id || '', 40),
        parentTaskId: sanitizeUntrustedText(input.parentTaskId || '', 40),
        handoffId: sanitizeUntrustedText(input.handoffId || '', 40),
        title,
        botRole,
        botModel,
        controlState: 'active',
        pauseReason: '',
        bossHint: sanitizeUntrustedText(input.bossHint || '', 400),
        source: ['manual', 'feature', 'task_plan', 'github_issue', 'handoff'].includes(input.source) ? input.source : 'manual',
        issueNumber: Number.isInteger(Number(input.issueNumber)) && Number(input.issueNumber) > 0 ? Number(input.issueNumber) : null,
        featureId: input.featureId ? sanitizeUntrustedText(input.featureId, 40) : '',
        branch: input.branch ? sanitizeUntrustedText(input.branch, 90) : '',
        worktreePath: storedWorktreePath,
        reviewTargetLane: storedReviewTargetLane,
        baseBranch: input.baseBranch ? sanitizeUntrustedText(input.baseBranch, 90) : '',
        status: ownedFiles.length > 0 || storedWorktreePath ? 'scoped' : 'queued',
        ownedFiles,
        checklist,
        idleGuard: {
          maxNoProgress,
          noProgressStreak: 0,
          lastFingerprint: '',
          lastErrorSig: '',
          stepCount: 0,
          maxSteps,
          emptyMovementsBlocked: 0,
        },
        autoRelay: {
          loopCount: 0,
          maxAutoLoops: bus?.autopilot?.maxAutoLoops || DEFAULT_MAX_AUTO_LOOPS,
          lastRelayedHead: '',
          lastRelayedRole: '',
          lastRelayTaskId: '',
          lastBounceHandoffId: '',
          bouncedFromRole: '',
        },
        retryCount: 0,
        maxRetries,
        conversationId: input.conversationId ? sanitizeUntrustedText(input.conversationId, 120) : '',
        notes: input.notes ? sanitizeUntrustedText(input.notes, 2000) : '',
        lastVerify: null,
        lastReview: null,
        prUrl: '',
        prNumber: null,
        createdAt: now,
        updatedAt: now,
        history: [],
      };
      const overrideNote = input.bossOverride || input.allowOverlap ? ' [AUDIT: bossOverride/allowOverlap]' : '';
      appendHistory(task, 'created', `建立任務（${task.source}${botRole ? ` / ${botRole}` : ''}）${overrideNote}`);
      ledger.tasks.unshift(task);

      if (botModel === 'flash' || botModel === 'flash_lite' || botModel === 'helium' || botModel === 'hydrogen') {
        try {
          recordOptimizationEvent(dataDir, workspace, 'tier_routed', 1);
        } catch {
          // non-fatal
        }
      }
      if (bus?.repoDigest?.summary) {
        try {
          recordOptimizationEvent(dataDir, workspace, 'shared_digest_hit', 1);
        } catch {
          // non-fatal
        }
      }
    } else {
      assertTaskControllable(dataDir, task);

      // Protect Little Jobs Completion Lock from empty-checklist wipe or forged done:true items
      if (input.checklist !== undefined) {
        const nextChecklist = normalizeChecklist(input.checklist, { allowDone: false, existingItems: task.checklist });
        if (task.checklist.length > 0 && nextChecklist.length === 0 && !input.bossOverride) {
          throw new Error('小任務完成鎖保護：不可清空既有小任務清單以繞過驗收閘門');
        }
        task.checklist = nextChecklist;
      }

      let structuralChange = false;
      if (input.title !== undefined) {
        const cleanTitle = sanitizeUntrustedText(input.title, 180).trim();
        if (cleanTitle) task.title = cleanTitle;
      }
      if (input.branch !== undefined) {
        const nextBranch = sanitizeUntrustedText(input.branch, 90);
        if (nextBranch !== task.branch) structuralChange = true;
        task.branch = nextBranch;
      }
      if (input.worktreePath !== undefined) {
        const nextWt = String(input.worktreePath || '');
        if (nextWt !== task.worktreePath) structuralChange = true;
        task.worktreePath = nextWt;
      }
      if (input.reviewTargetLane !== undefined) {
        task.reviewTargetLane = String(input.reviewTargetLane || '');
      }
      if (input.baseBranch !== undefined) task.baseBranch = sanitizeUntrustedText(input.baseBranch, 90);
      if (input.ownedFiles !== undefined) {
        if (JSON.stringify(ownedFiles) !== JSON.stringify(task.ownedFiles)) structuralChange = true;
        task.ownedFiles = ownedFiles;
      }
      if (input.notes !== undefined) task.notes = sanitizeUntrustedText(input.notes, 2000);
      if (input.bossHint !== undefined) task.bossHint = sanitizeUntrustedText(input.bossHint, 400);
      if (input.missionId !== undefined) task.missionId = sanitizeUntrustedText(input.missionId, 40);
      if (input.botRole !== undefined && VALID_BOT_ROLES.has(String(input.botRole))) {
        task.botRole = normalizeBotRole(input.botRole);
      }
      if (input.botModel !== undefined && VALID_BOT_MODELS.has(String(input.botModel))) {
        task.botModel = String(input.botModel);
      }
      if (input.conversationId !== undefined) task.conversationId = sanitizeUntrustedText(input.conversationId, 120);
      if (input.maxRetries !== undefined) {
        task.maxRetries = Math.min(Math.max(Number(input.maxRetries) || DEFAULT_MAX_RETRIES, 1), 10);
      }

      // Structural changes or newly incomplete checklist invalidate prior verify/review proofs
      if (
        (structuralChange || getIncompleteChecklist(task).length > 0) &&
        ['verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)
      ) {
        task.status = 'running';
        task.lastVerify = null;
        task.lastReview = null;
      }
      if (task.status === 'queued' && (task.ownedFiles.length > 0 || task.worktreePath)) {
        task.status = 'scoped';
      }
      task.updatedAt = now;
      const overrideNote = input.bossOverride || input.allowOverlap ? ' [AUDIT: bossOverride/allowOverlap]' : '';
      appendHistory(task, 'updated', `更新任務設定${overrideNote}`);
    }

    saveLedger(dataDir, ledger);
    return { ok: true, task, conflictReport };
  });
}

export function transitionTask(dataDir, taskId, toStatus, meta = {}) {
  if (!TASK_STATUSES.includes(toStatus)) {
    throw new Error(`無效目標狀態：${toStatus}`);
  }

  let autopilotOutcome = null;

  const coreResult = withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error(`搵唔到任務：${taskId}`);
    }

    const allowed = ALLOWED_TRANSITIONS[task.status] || [];
    if (!allowed.includes(toStatus)) {
      throw new Error(`狀態機攔截：唔允許由「${task.status}」直接跳去「${toStatus}」（容許：${allowed.join(', ') || '無'}）`);
    }

    const bus = getWorkspaceBus(dataDir, task.workspace);
    // Global emergency stop blocks EVERY transition except abort (including aborted -> queued)
    if (toStatus !== 'aborted') {
      if (bus?.mainGoal?.bossPaused) {
        throw new Error(`全域煞停生效中（Boss Emergency Stop）：${bus.mainGoal.pauseReason || '老細已暫停所有 Bot'}，請先解除全域煞停`);
      }
    }

    // Controllability guard: paused/recalled/spin-stopped/loop-stopped bots CANNOT bypass via transitionTask
    if (toStatus !== 'aborted' && !(task.status === 'aborted' && toStatus === 'queued')) {
      assertTaskControllable(dataDir, task);
    }

    if (ACTIVE_OWNERSHIP_STATUSES.has(toStatus) && !ACTIVE_OWNERSHIP_STATUSES.has(task.status)) {
      assertNoOwnershipConflict(ledger, task.workspace, task.ownedFiles, task.id, false);
    }

    // Little Jobs Completion Lock: bots CANNOT close work while any little job is unfinished
    if (['verified', 'blind_reviewed', 'draft_pr_ready', 'merged'].includes(toStatus)) {
      const pending = getIncompleteChecklist(task);
      if (pending.length > 0) {
        try {
          recordOptimizationEvent(dataDir, task.workspace, 'premature_close_blocked', 1);
        } catch {
          // non-fatal
        }
        throw new Error(
          `小任務未完成攔截（Completion Lock）：任務 ${task.id} 尚有 ${pending.length} 項小任務未完成（「${pending[0].text}」等），禁止提前收工！`
        );
      }
    }

    // Deterministic verify guard — NEVER accept caller-forged verifyResult here
    if (toStatus === 'verified') {
      if (!task.lastVerify || task.lastVerify.ok !== true) {
        throw new Error('確定性閘門攔截：必須先經 run_lane_verify 取得真實通過結果（exit 0），禁止口頭或偽造宣告 verified');
      }
    }

    if (toStatus === 'draft_pr_ready') {
      const prUrl = String(meta.prUrl || task.prUrl || '').trim();
      if (!PR_URL_RE.test(prUrl)) {
        throw new Error('確定性閘門攔截：必須附有真實 Pull Request URL（含 /pull/<num>）先可進入 draft_pr_ready');
      }
      task.prUrl = prUrl;
      if (meta.prNumber) task.prNumber = Number(meta.prNumber);
    }

    if (toStatus === 'blind_reviewed') {
      const reviewer = sanitizeUntrustedText(meta.reviewer || 'human/redteam', 80).trim();
      task.lastReview = {
        verdict: 'approved',
        reviewer,
        notes: sanitizeUntrustedText(meta.notes || '紅隊盲審通過，零 High/Critical 缺陷', 1500),
        reviewedAt: new Date().toISOString(),
      };
    }

    if (toStatus === 'running') {
      const autopilotOn = Boolean(bus?.autopilot?.enabled);
      const maxLoops = Math.min(
        Math.max(Number(bus?.autopilot?.maxAutoLoops) || task.autoRelay?.maxAutoLoops || DEFAULT_MAX_AUTO_LOOPS, 1),
        4
      );
      const parentImpl =
        meta.reviewRejected && autopilotOn && task.parentTaskId && task.source === 'handoff'
          ? ledger.tasks.find((p) => p.id === task.parentTaskId && !TERMINAL_STATUSES.has(p.status))
          : null;
      const targetImpl = parentImpl || task;
      const isAutopilotReject = Boolean(meta.reviewRejected && autopilotOn);
      const hitAutoCap = isAutopilotReject && (targetImpl.autoRelay?.loopCount || 0) >= maxLoops;

      if (!hitAutoCap) {
        assertNotBreakerTripped(task);
      }
      if (['running', 'verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)) {
        task.retryCount = (task.retryCount || 0) + 1;
      }
      task.lastVerify = null;
      if (meta.reviewRejected) {
        const cleanReviewer = sanitizeUntrustedText(meta.reviewer || 'human/redteam', 80);
        const cleanNotes = sanitizeUntrustedText(meta.notes || '盲審退回修改', 1500);
        task.lastReview = {
          verdict: 'rejected',
          reviewer: cleanReviewer,
          notes: cleanNotes,
          reviewedAt: new Date().toISOString(),
        };

        if (autopilotOn) {
          const fromRole =
            normalizeBotRole(meta.reviewer) ||
            (parentImpl ? normalizeBotRole(task.botRole) || 'redteam' : /qa|測試/i.test(cleanReviewer) ? 'qa' : 'redteam');
          const compactFindings = sanitizeUntrustedText(cleanNotes, 220);

          // HIGH-1: Never silently reactivate a paused / recalled / spin-stopped / breaker-tripped parent!
          const parentLocked =
            Boolean(parentImpl) &&
            (parentImpl.controlState !== 'active' ||
              isSpinPaused(parentImpl) ||
              isLoopPaused(parentImpl) ||
              isBreakerTripped(parentImpl));

          if (parentLocked) {
            parentImpl.lastReview = { ...task.lastReview };
            parentImpl.bossHint = compactFindings;
            parentImpl.updatedAt = new Date().toISOString();
            appendHistory(
              parentImpl,
              'autopilot_bounce_blocked_parent_paused',
              `子任務退回已記錄，但父任務處於受控停機（${parentImpl.controlState}/${parentImpl.pauseReason || 'breaker'}），拒絕靜默重啟`
            );
            autopilotOutcome = {
              action: 'paused_for_boss',
              pausedForBoss: true,
              taskId: parentImpl.id,
              workspace: parentImpl.workspace,
              title: parentImpl.title,
              botRole: parentImpl.botRole,
              fromRole,
              loopCount: parentImpl.autoRelay.loopCount,
              maxAutoLoops: maxLoops,
              reason: compactFindings,
            };
          } else {
            if (parentImpl) {
              parentImpl.retryCount = (parentImpl.retryCount || 0) + 1;
              parentImpl.lastReview = { ...task.lastReview };
            }
            targetImpl.autoRelay.maxAutoLoops = maxLoops;
            const hitLoopCap = targetImpl.autoRelay.loopCount >= maxLoops;
            const hitRetryBreaker = isBreakerTripped(targetImpl);

            if (hitLoopCap || hitRetryBreaker) {
              targetImpl.status = 'running';
              targetImpl.lastVerify = null;
              targetImpl.controlState = 'paused';
              targetImpl.pauseReason = hitLoopCap ? 'autopilot_loop_limit' : 'retry_breaker_tripped';
              targetImpl.bossHint = compactFindings;
              targetImpl.updatedAt = new Date().toISOString();
              appendHistory(
                targetImpl,
                hitLoopCap ? 'autopilot_loop_limit_pause' : 'autopilot_retry_breaker_pause',
                hitLoopCap
                  ? `自動接力已達退回上限（${targetImpl.autoRelay.loopCount}/${maxLoops}），暫停待老細決策：${compactFindings}`
                  : `自動退回觸發重試熔斷（${targetImpl.retryCount}/${targetImpl.maxRetries}），暫停待老細解鎖：${compactFindings}`
              );
              autopilotOutcome = {
                action: 'paused_for_boss',
                pausedForBoss: true,
                taskId: targetImpl.id,
                workspace: targetImpl.workspace,
                title: targetImpl.title,
                botRole: targetImpl.botRole,
                fromRole,
                loopCount: targetImpl.autoRelay.loopCount,
                maxAutoLoops: maxLoops,
                reason: compactFindings,
              };
            } else {
              targetImpl.autoRelay.loopCount += 1;
              targetImpl.autoRelay.lastRelayedHead = '';
              targetImpl.autoRelay.bouncedFromRole = fromRole;
              targetImpl.status = 'running';
              targetImpl.lastVerify = null;
              targetImpl.controlState = 'active';
              targetImpl.pauseReason = '';
              targetImpl.bossHint = compactFindings;
              targetImpl.updatedAt = new Date().toISOString();
              appendHistory(
                targetImpl,
                'autopilot_bounce',
                `自動退回第 ${targetImpl.autoRelay.loopCount}/${maxLoops} 輪（來自 ${fromRole}）：${compactFindings}`
              );
              autopilotOutcome = {
                action: 'bounced_to_implementer',
                pausedForBoss: false,
                taskId: targetImpl.id,
                workspace: targetImpl.workspace,
                title: targetImpl.title,
                botRole: targetImpl.botRole || 'coder',
                branch: targetImpl.branch || '',
                worktreePath: targetImpl.worktreePath || '',
                ownedFiles: [...(targetImpl.ownedFiles || [])],
                fromRole,
                toRole: targetImpl.botRole || 'coder',
                loopCount: targetImpl.autoRelay.loopCount,
                maxAutoLoops: maxLoops,
                findings: compactFindings,
              };
            }
          }

          // If rejection was filed on a child relay task with an active parent, terminate the finished relay child cleanly
          if (parentImpl) {
            task.controlState = 'terminated';
            task.pauseReason = 'relay_rejected';
          }
        }
      }
    }

    if (toStatus === 'merged') {
      task.controlState = 'completed';
      task.pauseReason = '';
    } else if (toStatus === 'aborted') {
      task.controlState = 'terminated';
      task.pauseReason = 'aborted';
    } else if (toStatus === 'queued' && task.status === 'aborted') {
      task.controlState = 'active';
      task.pauseReason = '';
      task.retryCount = 0;
      task.idleGuard.noProgressStreak = 0;
      task.autoRelay.loopCount = 0;
      task.autoRelay.lastRelayedHead = '';
    }

    if (meta.conversationId) {
      task.conversationId = sanitizeUntrustedText(meta.conversationId, 120);
    }

    const prev = task.status;
    if (autopilotOutcome && task.parentTaskId && task.source === 'handoff' && task.controlState === 'terminated') {
      task.status = 'aborted';
    } else {
      task.status = toStatus;
    }
    task.updatedAt = new Date().toISOString();
    appendHistory(task, `transition:${prev}->${task.status}`, meta.notes || meta.reason || '');

    saveLedger(dataDir, ledger);
    return { ok: true, task };
  });

  // Perform context_bus writes strictly AFTER releasing ledger.json lock (prevents lock-order deadlocks)
  if (autopilotOutcome?.action === 'bounced_to_implementer') {
    const safeFiles = (autopilotOutcome.ownedFiles || []).filter((f) => scanSensitivePaths([f]).length === 0).slice(0, 8);
    const hRes = publishHandoff(dataDir, autopilotOutcome.workspace, {
      fromTaskId: taskId,
      fromRole: autopilotOutcome.fromRole,
      toRole: autopilotOutcome.toRole,
      toTaskId: autopilotOutcome.taskId,
      summary: `[REJECT ${autopilotOutcome.loopCount}/${autopilotOutcome.maxAutoLoops}] ${autopilotOutcome.findings}`,
      changedFiles: safeFiles,
      nextAction: '按退回缺陷做最小手術修復並重跑 HEAD Verify',
    });
    try {
      recordAutopilotEvent(dataDir, autopilotOutcome.workspace, 'bounce');
    } catch {
      // non-fatal
    }
    const bouncedTask = attachAutopilotBounceHandoff(dataDir, autopilotOutcome.taskId, hRes.handoff.id);
    const freshBus = getWorkspaceBus(dataDir, autopilotOutcome.workspace);
    let bounceCustomBot = null;
    let bounceBotId = autopilotOutcome.toRole;
    try {
      const bindings = getTaskBotBindings(dataDir);
      const boundId = Object.hasOwn(bindings, autopilotOutcome.taskId) ? bindings[autopilotOutcome.taskId] : '';
      if (boundId && !Object.hasOwn(BOT_ROLE_MAP, boundId)) {
        bounceCustomBot = getCustomBot(dataDir, boundId);
        if (bounceCustomBot) bounceBotId = bounceCustomBot.id;
      }
    } catch {
      bounceCustomBot = null;
    }
    let bouncePlaybook = '';
    let bounceLessons = [];
    try {
      const mem = listBotLessons(dataDir, bounceBotId);
      bouncePlaybook = mem.playbook || '';
      bounceLessons = mem.lessons || [];
    } catch {
      // non-fatal
    }
    const compiledPrompt = compileBotPrompt({
      role: bounceCustomBot ? 'custom' : autopilotOutcome.toRole,
      customBot: bounceCustomBot,
      mission: bouncedTask?.title || autopilotOutcome.title,
      mainGoal: freshBus.mainGoal,
      task: bouncedTask || coreResult.task,
      workspace: autopilotOutcome.workspace,
      worktreePath: autopilotOutcome.worktreePath || autopilotOutcome.workspace,
      branch: autopilotOutcome.branch,
      sharedDigest: freshBus.repoDigest,
      incomingHandoff: hRes.handoff,
      bossHint: autopilotOutcome.findings,
      botPlaybook: bouncePlaybook,
      botLessons: bounceLessons,
    });
    autopilotOutcome = {
      ...autopilotOutcome,
      handoff: hRes.handoff,
      compiledPrompt,
    };
    if (bouncedTask && bouncedTask.id === coreResult.task.id) {
      coreResult.task = bouncedTask;
    }
  } else if (autopilotOutcome?.action === 'paused_for_boss') {
    try {
      recordAutopilotEvent(dataDir, autopilotOutcome.workspace, 'loop_pause');
    } catch {
      // non-fatal
    }
  }

  return autopilotOutcome ? { ...coreResult, autopilot: autopilotOutcome } : coreResult;
}

function attachAutopilotBounceHandoff(dataDir, taskId, handoffId) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    task.handoffId = sanitizeUntrustedText(handoffId, 40);
    task.autoRelay.lastBounceHandoffId = task.handoffId;
    task.updatedAt = new Date().toISOString();
    saveLedger(dataDir, ledger);
    return task;
  });
}

export function claimAutoRelayDispatch(dataDir, taskId, { headCommit = '', toRole = '' } = {}) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task || task.controlState !== 'active' || task.status !== 'verified') {
      return { claimed: false, task: task || null };
    }
    if (task.autoRelay.lastRelayedHead === headCommit && task.autoRelay.lastRelayedRole === toRole) {
      return { claimed: false, task };
    }
    task.autoRelay.lastRelayedHead = String(headCommit || '');
    task.autoRelay.lastRelayedRole = String(toRole || '');
    task.updatedAt = new Date().toISOString();
    saveLedger(dataDir, ledger);
    return { claimed: true, task };
  });
}

export function releaseAutoRelayClaim(dataDir, taskId, { headCommit = '', toRole = '' } = {}) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    if (task.autoRelay.lastRelayedHead === headCommit && task.autoRelay.lastRelayedRole === toRole) {
      task.autoRelay.lastRelayedHead = '';
      task.autoRelay.lastRelayedRole = '';
      task.updatedAt = new Date().toISOString();
      saveLedger(dataDir, ledger);
    }
    return task;
  });
}

export function recordAutoRelayDispatch(dataDir, taskId, { headCommit = '', toRole = '', relayTaskId = '' } = {}) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    task.autoRelay.lastRelayedHead = String(headCommit || '');
    task.autoRelay.lastRelayedRole = String(toRole || '');
    task.autoRelay.lastRelayTaskId = String(relayTaskId || '');
    task.updatedAt = new Date().toISOString();
    appendHistory(task, 'autopilot_relay', `HEAD Verify 綠燈，已自動發送 <=350t 交接包予 ${toRole}（${relayTaskId}）`);
    saveLedger(dataDir, ledger);
    return task;
  });
}

export function controlTask(dataDir, taskId, action, opts = {}) {
  const ALLOWED_ACTIONS = new Set(['pause', 'resume', 'unblock', 'recall', 'redirect', 'abort']);
  if (!ALLOWED_ACTIONS.has(action)) {
    throw new Error(`無效 Bot 控制指令：${action}`);
  }

  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`搵唔到任務：${taskId}`);

    const now = new Date().toISOString();
    const note = sanitizeUntrustedText(opts.notes || opts.hint || '', 400).trim();
    const bus = getWorkspaceBus(dataDir, task.workspace);

    if (action === 'pause') {
      if (TERMINAL_STATUSES.has(task.status)) throw new Error('已結束任務無法暫停');
      task.controlState = 'paused';
      task.pauseReason = 'boss_paused';
      appendHistory(task, 'boss_pause', note || '老細手動暫停 Bot');
    } else if (action === 'resume') {
      if (TERMINAL_STATUSES.has(task.status)) throw new Error('已結束任務無法繼續');
      if (bus?.mainGoal?.bossPaused) throw new Error('全域緊急煞停生效中，請先解除全域煞停');
      if (
        task.pauseReason === 'empty_movement_detected' ||
        task.pauseReason === 'autopilot_loop_limit' ||
        isBreakerTripped(task)
      ) {
        throw new Error('此 Bot 係因空轉、自動接力上限或重試熔斷而煞停，請改用「解鎖重啟（unblock）」並提供老細指示');
      }
      assertNoOwnershipConflict(ledger, task.workspace, task.ownedFiles, task.id, false);
      task.controlState = 'active';
      task.pauseReason = '';
      appendHistory(task, 'boss_resume', note || '老細恢復 Bot 執行');
    } else if (action === 'unblock') {
      if (TERMINAL_STATUSES.has(task.status)) throw new Error('已結束任務無法解鎖');
      if (bus?.mainGoal?.bossPaused) throw new Error('全域緊急煞停生效中，請先解除全域煞停');
      assertNoOwnershipConflict(ledger, task.workspace, task.ownedFiles, task.id, false);
      task.controlState = 'active';
      task.pauseReason = '';
      task.retryCount = 0;
      task.idleGuard.noProgressStreak = 0;
      task.idleGuard.lastErrorSig = '';
      task.idleGuard.stepCount = 0;
      task.autoRelay.loopCount = 0;
      task.autoRelay.lastRelayedHead = '';
      task.autoRelay.bouncedFromRole = '';
      if (note) task.bossHint = note;
      appendHistory(task, 'boss_unblock', note || '老細檢視後解鎖重啟並重置防空轉／自動接力計數');
    } else if (action === 'recall') {
      if (TERMINAL_STATUSES.has(task.status)) throw new Error('已結束任務無需召回');
      task.controlState = 'recalled';
      task.pauseReason = 'recalled_to_boss';
      if (note) task.bossHint = note;
      appendHistory(task, 'boss_recall', note || '老細召回收權，交回總工程師統籌');
    } else if (action === 'redirect') {
      if (TERMINAL_STATUSES.has(task.status)) throw new Error('已結束任務無法改派');
      if (bus?.mainGoal?.bossPaused) throw new Error('全域緊急煞停生效中，請先解除全域煞停再調焦');
      if (
        task.pauseReason === 'empty_movement_detected' ||
        task.pauseReason === 'autopilot_loop_limit' ||
        isBreakerTripped(task)
      ) {
        throw new Error('此 Bot 係因空轉、自動接力上限或重試熔斷而煞停，請先用「老細解鎖（unblock）」再調焦');
      }
      if (opts.title !== undefined) {
        const cleanTitle = sanitizeUntrustedText(opts.title, 180).trim();
        if (cleanTitle) task.title = cleanTitle;
      }
      if (opts.ownedFiles !== undefined) {
        const nextOwned = normalizeOwnedFiles(opts.ownedFiles);
        const isReadOnlyRole = Boolean(BOT_ROLE_MAP[task.botRole]?.readOnly);
        assertFocusScopeAlignment(bus?.mainGoal, nextOwned, {
          bossOverride: Boolean(opts.bossOverride),
          readOnly: isReadOnlyRole,
        });
        assertNoOwnershipConflict(ledger, task.workspace, nextOwned, task.id, Boolean(opts.allowOverlap));
        task.ownedFiles = nextOwned;
      }
      if (opts.checklist !== undefined) {
        const nextChecklist = normalizeChecklist(opts.checklist, { allowDone: false, existingItems: task.checklist });
        if (task.checklist.length > 0 && nextChecklist.length === 0 && !opts.bossOverride) {
          throw new Error('小任務完成鎖保護：不可清空既有小任務清單');
        }
        task.checklist = nextChecklist;
      }
      if (note) task.bossHint = note;
      task.controlState = 'active';
      task.pauseReason = '';
      task.idleGuard.noProgressStreak = 0;
      if (['verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)) {
        task.status = 'running';
        task.lastVerify = null;
        task.lastReview = null;
      }
      appendHistory(task, 'boss_redirect', note || '老細調焦／更新指示');
    } else if (action === 'abort') {
      task.status = 'aborted';
      task.controlState = 'terminated';
      task.pauseReason = 'aborted';
      appendHistory(task, 'boss_abort', note || '老細終止 Bot 任務');
    }

    task.updatedAt = now;
    saveLedger(dataDir, ledger);
    return { ok: true, task };
  });
}

export function controlAllWorkspaceTasks(dataDir, workspace, action, reason = '') {
  if (!['pause_all', 'resume_all'].includes(action)) {
    throw new Error(`無效全局控制動作：${action}`);
  }
  const wsKey = normalizeComparePath(workspace);
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const now = new Date().toISOString();
    let affected = 0;

    for (const task of ledger.tasks) {
      if (normalizeComparePath(task.workspace) !== wsKey) continue;
      if (TERMINAL_STATUSES.has(task.status)) continue;

      if (action === 'pause_all') {
        if (task.controlState === 'active') {
          task.controlState = 'paused';
          task.pauseReason = 'boss_global_pause';
          task.updatedAt = now;
          appendHistory(task, 'boss_global_pause', reason || '老細全域緊急煞停');
          affected += 1;
        }
      } else if (action === 'resume_all') {
        if (task.controlState === 'paused' && task.pauseReason === 'boss_global_pause') {
          task.controlState = 'active';
          task.pauseReason = '';
          task.updatedAt = now;
          appendHistory(task, 'boss_global_resume', reason || '老細解除全域煞停');
          affected += 1;
        }
      }
    }

    saveLedger(dataDir, ledger);
    return { ok: true, affected };
  });
}

export function updateTaskChecklist(dataDir, taskId, { op = 'toggle', itemId = '', text = '', done, evidence, bossOverride = false } = {}) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`搵唔到任務：${taskId}`);
    assertTaskControllable(dataDir, task);

    const now = new Date().toISOString();
    if (!Array.isArray(task.checklist)) task.checklist = [];

    if (op === 'add') {
      const clean = sanitizeUntrustedText(text, 200).trim();
      if (!clean) throw new Error('小任務內容不能為空');
      if (task.checklist.length >= 20) throw new Error('單一 Bot 最多支援 20 項小任務');
      task.checklist.push({
        id: `J-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        text: clean,
        done: false,
        everDone: false,
        evidence: '',
        updatedAt: now,
      });
      if (['verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)) {
        task.status = 'running';
        task.lastVerify = null;
        task.lastReview = null;
      }
      appendHistory(task, 'checklist_add', clean);
    } else if (op === 'remove') {
      if (task.checklist.length <= 1 && !bossOverride) {
        throw new Error('小任務完成鎖保護：不可刪除最後一項小任務，避免繞過驗收閘門');
      }
      const before = task.checklist.length;
      task.checklist = task.checklist.filter((it) => it.id !== itemId);
      if (task.checklist.length === before) throw new Error(`搵唔到小任務項目：${itemId}`);
      appendHistory(task, 'checklist_remove', itemId);
    } else if (op === 'toggle' || op === 'update') {
      const item = task.checklist.find((it) => it.id === itemId);
      if (!item) throw new Error(`搵唔到小任務項目：${itemId}`);
      const prevDone = Boolean(item.done);
      if (done !== undefined) item.done = Boolean(done);
      else if (op === 'toggle') item.done = !item.done;
      if (text !== undefined && sanitizeUntrustedText(text, 200).trim()) {
        item.text = sanitizeUntrustedText(text, 200).trim();
      }
      if (evidence !== undefined) {
        item.evidence = sanitizeUntrustedText(evidence, 240).trim();
      }
      item.updatedAt = now;
      if (!item.done && ['verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)) {
        task.status = 'running';
        task.lastVerify = null;
        task.lastReview = null;
      }
      // Only FIRST-TIME completion counts as forward progress (prevents toggle spam from bypassing Anti-Spin!)
      if (!prevDone && item.done && !item.everDone) {
        item.everDone = true;
        task.idleGuard.noProgressStreak = 0;
      }
      appendHistory(task, item.done ? 'checklist_done' : 'checklist_reopen', item.text);
    } else {
      throw new Error(`無效小任務操作：${op}`);
    }

    task.updatedAt = now;
    saveLedger(dataDir, ledger);
    return {
      ok: true,
      task,
      pendingCount: getIncompleteChecklist(task).length,
    };
  });
}

export function reportBotStep(
  dataDir,
  taskId,
  { headCommit = '', dirtyDiffHash = '', note = '', madeProgress = false, serverVerified = false } = {}
) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`搵唔到任務：${taskId}`);
    assertTaskControllable(dataDir, task);

    const fp = shortHash(`${headCommit}|${dirtyDiffHash}|${checklistSignature(task)}`);
    task.idleGuard.stepCount += 1;

    const fpChanged = Boolean(task.idleGuard.lastFingerprint && fp !== task.idleGuard.lastFingerprint);
    const firstStep = !task.idleGuard.lastFingerprint;
    // When backed by real server git fingerprint, never let caller-claimed madeProgress override an unchanged tree!
    const effectiveProgress = firstStep || fpChanged || (!serverVerified && Boolean(madeProgress));

    if (effectiveProgress) {
      task.idleGuard.noProgressStreak = 0;
    } else {
      task.idleGuard.noProgressStreak += 1;
    }
    task.idleGuard.lastFingerprint = fp;

    let autoPaused = false;
    if (
      task.idleGuard.noProgressStreak >= task.idleGuard.maxNoProgress ||
      task.idleGuard.stepCount >= task.idleGuard.maxSteps
    ) {
      autoPaused = true;
      task.controlState = 'paused';
      task.pauseReason = 'empty_movement_detected';
      task.idleGuard.emptyMovementsBlocked += 1;
      appendHistory(
        task,
        'anti_spin_auto_pause',
        `偵測到空轉（無進展 ${task.idleGuard.noProgressStreak}/${task.idleGuard.maxNoProgress}，步數 ${task.idleGuard.stepCount}/${task.idleGuard.maxSteps}），已自動暫停慳 Token`
      );
      try {
        recordOptimizationEvent(dataDir, task.workspace, 'empty_movement_blocked', 1);
      } catch {
        // non-fatal
      }
    } else {
      appendHistory(task, 'step_heartbeat', note || `步數 ${task.idleGuard.stepCount}/${task.idleGuard.maxSteps}`);
    }

    task.updatedAt = new Date().toISOString();
    saveLedger(dataDir, ledger);
    return { ok: true, task, autoPaused };
  });
}

export function recordVerifyResult(dataDir, taskId, verifyResult, { dirtyDiffHash = '' } = {}) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) return null;

    assertTaskControllable(dataDir, task);
    assertNotBreakerTripped(task);
    if (!ACTIVE_OWNERSHIP_STATUSES.has(task.status)) {
      assertNoOwnershipConflict(ledger, task.workspace, task.ownedFiles, task.id, false);
    }

    const fp = shortHash(`${verifyResult.headCommit || ''}|${dirtyDiffHash}|${checklistSignature(task)}`);
    const errSig = verifyResult.ok ? '' : shortHash(String(verifyResult.outputTail || '').slice(-400));

    task.lastVerify = verifyResult;
    task.idleGuard.stepCount += 1;
    task.updatedAt = new Date().toISOString();

    let blockedByChecklist = false;
    let autoPaused = false;

    if (verifyResult.ok) {
      task.idleGuard.noProgressStreak = 0;
      task.idleGuard.lastFingerprint = fp;
      task.idleGuard.lastErrorSig = '';

      const pending = getIncompleteChecklist(task);
      if (pending.length > 0) {
        blockedByChecklist = true;
        if (task.status === 'queued' || task.status === 'scoped') {
          task.status = 'running';
        }
        appendHistory(
          task,
          'verify_pass_checklist_pending',
          `${verifyResult.cmd} 通過，但尚有 ${pending.length} 項小任務未完成，暫不准收工`
        );
        try {
          recordOptimizationEvent(dataDir, task.workspace, 'premature_close_blocked', 1);
        } catch {
          // non-fatal
        }
      } else if (['queued', 'scoped', 'running'].includes(task.status)) {
        const prev = task.status;
        task.status = 'verified';
        appendHistory(task, `verify_pass:${prev}->verified`, `${verifyResult.cmd} (${verifyResult.durationMs}ms)`);
      } else {
        appendHistory(task, 'verify_pass', `${verifyResult.cmd} (${verifyResult.durationMs}ms)`);
      }
    } else {
      task.retryCount = (task.retryCount || 0) + 1;
      if (['verified', 'blind_reviewed', 'draft_pr_ready'].includes(task.status)) {
        task.status = 'running';
      }

      const sameFp = Boolean(task.idleGuard.lastFingerprint && fp === task.idleGuard.lastFingerprint);
      const sameErr = Boolean(task.idleGuard.lastErrorSig && errSig === task.idleGuard.lastErrorSig);
      if (sameFp || sameErr) {
        task.idleGuard.noProgressStreak += 1;
      } else {
        task.idleGuard.noProgressStreak = 0;
      }
      task.idleGuard.lastFingerprint = fp;
      task.idleGuard.lastErrorSig = errSig;

      const spinTripped = task.idleGuard.noProgressStreak >= task.idleGuard.maxNoProgress;
      const breakerHit = isBreakerTripped(task);

      if (spinTripped) {
        autoPaused = true;
        task.controlState = 'paused';
        task.pauseReason = 'empty_movement_detected';
        task.idleGuard.emptyMovementsBlocked += 1;
        appendHistory(
          task,
          'anti_spin_auto_pause',
          `${verifyResult.cmd} 重複無進展失敗（${task.idleGuard.noProgressStreak}/${task.idleGuard.maxNoProgress}），已自動煞停省 Token`
        );
        try {
          recordOptimizationEvent(dataDir, task.workspace, 'empty_movement_blocked', 1);
        } catch {
          // non-fatal
        }
      } else if (breakerHit) {
        autoPaused = true;
        task.controlState = 'paused';
        task.pauseReason = 'retry_breaker_tripped';
        appendHistory(
          task,
          'verify_fail_breaker_hit',
          `${verifyResult.cmd} exit=${verifyResult.exitCode} (retry ${task.retryCount}/${task.maxRetries})`
        );
      } else {
        appendHistory(
          task,
          'verify_fail',
          `${verifyResult.cmd} exit=${verifyResult.exitCode} (retry ${task.retryCount}/${task.maxRetries})`
        );
      }
    }

    saveLedger(dataDir, ledger);
    task._meta = { blockedByChecklist, autoPaused, pendingChecklistCount: getIncompleteChecklist(task).length };
    return task;
  });
}

export function linkConversation(dataDir, taskId, conversationId, note = '') {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const task = ledger.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`搵唔到任務：${taskId}`);
    assertTaskControllable(dataDir, task);
    if (task.status === 'queued' || task.status === 'scoped') {
      assertNotBreakerTripped(task);
      assertNoOwnershipConflict(ledger, task.workspace, task.ownedFiles, task.id, false);
      task.status = 'running';
      task.lastVerify = null;
    }
    task.conversationId = sanitizeUntrustedText(conversationId, 120);
    task.updatedAt = new Date().toISOString();
    appendHistory(task, 'session_linked', note || `綁定背景對話 ${task.conversationId}`);
    saveLedger(dataDir, ledger);
    return { ok: true, task };
  });
}

export function deleteTask(dataDir, taskId) {
  return withFileLock(ledgerPath(dataDir), () => {
    const ledger = loadLedger(dataDir);
    const target = ledger.tasks.find((t) => t.id === taskId);
    if (!target) {
      throw new Error(`搵唔到任務：${taskId}`);
    }
    const bus = getWorkspaceBus(dataDir, target.workspace);
    if (bus?.mainGoal?.bossPaused) {
      throw new Error('全域緊急煞停生效中，暫停刪除任務紀錄');
    }
    ledger.tasks = ledger.tasks.filter((t) => t.id !== taskId);
    saveLedger(dataDir, ledger);
    return { ok: true, deleted: taskId };
  });
}

export function summarizeLedger(tasks = []) {
  const counts = {
    total: tasks.length,
    queued: 0,
    scoped: 0,
    running: 0,
    verified: 0,
    blind_reviewed: 0,
    draft_pr_ready: 0,
    merged: 0,
    aborted: 0,
    breakerTripped: 0,
    paused: 0,
    spinPaused: 0,
    loopPaused: 0,
    readyToShip: 0,
  };
  for (const t of tasks) {
    if (counts[t.status] !== undefined) counts[t.status] += 1;
    if (isBreakerTripped(t)) counts.breakerTripped += 1;
    if (!TERMINAL_STATUSES.has(t.status) && t.controlState === 'paused') counts.paused += 1;
    if (isSpinPaused(t)) counts.spinPaused += 1;
    if (isLoopPaused(t)) counts.loopPaused += 1;
    if (['verified', 'blind_reviewed'].includes(t.status) && getIncompleteChecklist(t).length === 0) {
      counts.readyToShip += 1;
    }
  }
  return counts;
}
