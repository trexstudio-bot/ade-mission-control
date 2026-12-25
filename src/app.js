import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import {
  LOCALE_NAMES,
  LOCALE_SHORT_LABELS,
  SUPPORTED_LOCALES,
  loadSavedLocale,
  saveLocale,
  t as i18nT,
  trRole,
  trRoleShort,
  trTier,
} from './i18n.js';
import { botAvatar, icon, resolveBotAnimState } from './icons.js';

const PRO_MODE_STORAGE_KEY = 'ade.proMode';
const SIDEBAR_STORAGE_KEY = 'ade.sidebarCollapsed';
const THEME_STORAGE_KEY = 'ade.theme';
const AVATAR_STYLES = ['visor', 'round', 'box', 'antenna', 'crown', 'shield'];
const ACCENT_PALETTE = ['#5e6ad2', '#38bdf8', '#22c55e', '#f59e0b', '#ec4899', '#a78bfa', '#14b8a6', '#f97316', '#ef4444'];
const PREVIEW_STATES = ['idle', 'thinking', 'working', 'spin', 'frozen', 'celebrate'];

function loadBoolStorage(key) {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function saveBoolStorage(key, enabled) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, enabled ? '1' : '0');
  } catch {
    // Graceful memory fallback in sandboxed iframe
  }
}
function loadThemeStorage() {
  try {
    const val = typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_STORAGE_KEY) : '';
    return val === 'light' || val === 'dark' ? val : '';
  } catch {
    return '';
  }
}
function saveThemeStorage(theme) {
  try {
    if (typeof localStorage !== 'undefined' && (theme === 'light' || theme === 'dark')) {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // ignore
  }
}
function applyUiTheme(theme) {
  if (theme !== 'light' && theme !== 'dark') return;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#ffffff' : '#09090b');
  }
}
function loadProMode() {
  return loadBoolStorage(PRO_MODE_STORAGE_KEY);
}
function saveProMode(enabled) {
  saveBoolStorage(PRO_MODE_STORAGE_KEY, enabled);
}
function tr(key, vars = null) {
  return i18nT(state.locale, key, vars);
}
function syncDocumentLocale() {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = state.locale;
    document.title = tr('appTitle');
  }
}
function roleNameOf(roleId, fallback = '') {
  return trRole(state.locale, roleId, fallback);
}
function roleShortOf(roleId, fallback = '') {
  return trRoleShort(state.locale, roleId, fallback);
}
function tierLabelOf(tierId, fallback = '') {
  return trTier(state.locale, tierId, fallback);
}
function isTradZhLocale() {
  return state.locale === 'zh-HK' || state.locale === 'zh-TW';
}

const rootEl = document.getElementById('root');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg, duration = 2800) {
  toastEl.textContent = String(msg ?? '');
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration);
}

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isSafeProofDataUrl(url) {
  return typeof url === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
}

function fmtNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n.toLocaleString('en-US') : String(fallback);
}

function fmtShortTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(state?.locale || 'en', { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

function slugify(text, fallback = 'bot') {
  const s = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 6);
  return s.length >= 2 ? `${s}-${rand}` : `${fallback}-${rand}`;
}

const STATUS_META = {
  queued: { cls: 'pill' },
  scoped: { cls: 'pill pill-accent' },
  running: { cls: 'pill pill-accent' },
  verified: { cls: 'pill pill-ok' },
  blind_reviewed: { cls: 'pill pill-ok' },
  draft_pr_ready: { cls: 'pill pill-accent' },
  merged: { cls: 'pill pill-ok' },
  aborted: { cls: 'pill pill-err' },
};

const CONTROL_META = {
  active: { cls: 'pill pill-ok' },
  paused: { cls: 'pill pill-warn' },
  recalled: { cls: 'pill pill-warn' },
  completed: { cls: 'pill pill-ok' },
  terminated: { cls: 'pill pill-err' },
};

const BOSS_MODES = [
  { id: 'auto', key: 'modeAuto', icon: 'sparkles' },
  { id: 'bug', key: 'modeBug', icon: 'bug' },
  { id: 'feature-ui', key: 'modeFeatureUi', icon: 'layout' },
];

function statusLabel(st) {
  const k = `status_${st}`;
  const val = tr(k);
  return val !== k ? val : String(st || '');
}
function ctrlLabel(ctrl) {
  const k = `ctrl_${ctrl}`;
  const val = tr(k);
  return val !== k ? val : String(ctrl || '');
}

let refreshSeq = 0;
let reviewSeq = 0;
let pollTimer = null;
let lastRefreshAt = 0;
const VISIBILITY_REFRESH_COOLDOWN_MS = 2500;

const state = {
  data: null,
  // Views: 'boss' | 'crew' | 'bot' | 'review' | 'ops'
  view: 'boss',
  selectedTaskId: '',
  opsSubTab: 'lanes', // 'lanes' | 'issues' | 'health' | 'kb'
  busyAction: false,
  errorBanner: '',

  // Transport & Mobile Companion state
  transportMode: 'mcp', // 'mcp' | 'http' | 'preview'
  httpToken: '',
  httpAuthRequired: false,
  httpAuthError: '',
  platform: 'desktop',

  // Global i18n, Theme, Sidebar & Simple-by-Default UX
  locale: loadSavedLocale(),
  proMode: loadProMode(),
  sidebarCollapsed: loadBoolStorage(SIDEBAR_STORAGE_KEY),
  theme: loadThemeStorage() || 'dark',

  // Boss Room 1-Input Composer
  missionInput: '',
  selectedMode: 'auto', // 'auto' | 'bug' | 'feature-ui'
  manualRole: '', // '' = use mode pill; otherwise one of built-in or custom bot IDs
  showAdvancedComposer: false,
  composerOwned: '',
  composerChecklistText: '',
  composerCopyDeps: true,
  inlineHints: {}, // taskId -> typed inline unblock hint
  inlineRemember: {}, // taskId -> boolean human opt-in checkbox (default false)

  // Bot Squad, Custom Bot Modal & Memory Drawer
  showBotModal: false,
  botModalEditId: '',
  botFormName: '',
  botFormSpecialty: '',
  botFormRoute: 'helium',
  botFormReadOnly: false,
  botFormAvatar: 'visor',
  botFormAccent: '#5e6ad2',
  botFormPlaybook: '',
  botPreviewState: 'idle',
  confirmDeleteBotId: '',
  memoryDrawerBotId: '',
  memoryLoading: false,
  memoryData: null, // { botId, lessons, playbook, exportMarkdown }
  memoryPlaybookDraft: '',
  newLessonDraft: '',
  editingLessonId: '',
  editingLessonText: '',
  confirmDeleteLessonId: '',
  showRejectFixStrip: false,
  rejectReasonDraft: '',
  rejectRememberRule: false,
  unblockRememberRule: false,

  // Inline editors / drawers / menus
  showAddRepo: false,
  showGoalEditor: false,
  showBotOverflowMenu: false,
  showRedirectForm: false,
  showUnblockForm: false,
  showHandoffForm: false,
  showNewLaneForm: false,
  showPrForm: false,
  newChecklistText: '',
  confirmAbortTaskId: '',
  confirmRemoveLanePath: '',
  autoPoll: false,

  // Review & 3-Second Visual Ship state
  selectedLanePath: '',
  review: null,
  reviewLoading: false,
  reviewGatesExpanded: false,
  showDiffDetails: false,
  lightboxProofIdx: -1,
  verifyPreset: 'auto',
  verifyRunning: false,
  prSubmitting: false,

  // Ops
  doctor: null,
  doctorLoading: false,
  telemetry: null,
  telemetryLoading: false,
  telemetryDays: 7,
  kbQuery: '',
  kbResults: null,
  kbLoading: false,

  // Host capabilities
  canSendMessage: false,
  canUpdateContext: false,
  canOpenLinks: false,
  connected: false,

  // Motion cue tracking (prevents re-playing one-shot animations on unrelated re-renders)
  animatedKeys: new Set(),
  pendingMotionKeys: new Set(),
  justDispatchedTaskId: '',
  lastAttentionCount: 0,
};

function consumeOneShotClass(key, cls) {
  if (!key) return '';
  if (state.animatedKeys.has(key)) return '';
  state.pendingMotionKeys.add(key);
  return cls;
}

function flushMotionKeys() {
  for (const k of state.pendingMotionKeys) {
    state.animatedKeys.add(k);
  }
  state.pendingMotionKeys.clear();
  if (state.animatedKeys.size > 400) {
    state.animatedKeys.clear();
  }
}

function renderRelayConnector() {
  return `<span class="relay-connector" aria-hidden="true">${icon('arrow-right', 12)}</span>`;
}

const app = new App({ name: 'ade-mission-control', version: '3.2.0' }, {});

function getRoleMap() {
  const list = state.data?.botCatalog || [];
  return Object.fromEntries(list.map((b) => [b.id, b]));
}

function resolveTaskBotId(task) {
  if (!task) return 'coder';
  const bound = state.data?.taskBotBindings?.[task.id];
  if (bound) return bound;
  return task.botRole || 'coder';
}

function getBotDisplayName(botOrId) {
  const id = typeof botOrId === 'string' ? botOrId : botOrId?.id || 'coder';
  const info = typeof botOrId === 'object' && botOrId ? botOrId : getRoleInfo(id);
  if (info.isCustom) return info.name || info.enName || id;
  return roleNameOf(id, info.enName || info.name || id);
}

function getBotShortName(botOrId) {
  const id = typeof botOrId === 'string' ? botOrId : botOrId?.id || 'coder';
  const info = typeof botOrId === 'object' && botOrId ? botOrId : getRoleInfo(id);
  if (info.isCustom) return info.shortName || info.name || id;
  return roleShortOf(id, info.shortName || id);
}

function getRoleInfo(roleId) {
  const map = getRoleMap();
  return (
    map[roleId] || {
      id: roleId || 'coder',
      name: roleNameOf(roleId || 'coder', 'Bot'),
      shortName: roleShortOf(roleId || 'coder', 'Bot'),
      enName: 'Specialist Bot',
      icon: 'bot',
      avatarStyle: 'visor',
      accentColor: '#5e6ad2',
      tier: 'flash',
      modelRoute: 'helium',
      tierLabel: tierLabelOf('helium'),
      needsLane: true,
      readOnly: false,
      summary: '',
      workflow: [],
      abilities: [],
      defaultHandoffs: ['redteam', 'boss'],
    }
  );
}

function getActiveTasks() {
  const tasks = state.data?.ledger?.tasks || [];
  return tasks.filter((t) => !['merged', 'aborted'].includes(t.status));
}

function getSelectedTask() {
  const tasks = state.data?.ledger?.tasks || [];
  return tasks.find((t) => t.id === state.selectedTaskId) || null;
}

function isTaskSpinOrBreaker(t) {
  if (!t) return false;
  return (
    (t.controlState === 'paused' &&
      (t.pauseReason === 'empty_movement_detected' || t.pauseReason === 'autopilot_loop_limit')) ||
    t.retryCount >= t.maxRetries
  );
}

function isTaskReadyToReview(t) {
  if (!t) return false;
  return t.controlState === 'active' && ['verified', 'blind_reviewed'].includes(t.status);
}

function splitInboxTasks(activeBots) {
  const needsYou = [];
  const runningHealthy = [];

  for (const t of activeBots) {
    if (isTaskSpinOrBreaker(t) || isTaskReadyToReview(t) || t.controlState === 'paused' || t.controlState === 'recalled') {
      needsYou.push(t);
    } else {
      runningHealthy.push(t);
    }
  }

  // Sort Needs You: spin/breaker first, then ready-to-review, then manually paused/recalled
  const rank = (t) => {
    if (isTaskSpinOrBreaker(t)) return 0;
    if (isTaskReadyToReview(t)) return 1;
    return 2;
  };
  needsYou.sort((a, b) => rank(a) - rank(b));
  return { needsYou, runningHealthy };
}

function normalizeView(tab) {
  if (tab === 'review') return 'review';
  if (tab === 'crew' || tab === 'bots') return 'crew';
  if (tab === 'ops' || tab === 'lanes' || tab === 'worktrees' || tab === 'health' || tab === 'knowledge') return 'ops';
  return 'boss';
}

function clampInsetPx(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '0px';
  return `${Math.min(Math.round(n), 120)}px`;
}

function applyHostContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return;
  if (ctx.theme === 'dark' || ctx.theme === 'light') {
    const saved = loadThemeStorage();
    const targetTheme = saved || ctx.theme;
    state.theme = targetTheme;
    applyDocumentTheme(targetTheme);
    applyUiTheme(targetTheme);
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
  if (ctx.styles?.css?.fonts) {
    applyHostFonts(ctx.styles.css.fonts);
  }
  if (ctx.safeAreaInsets && typeof ctx.safeAreaInsets === 'object') {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--host-safe-top', clampInsetPx(ctx.safeAreaInsets.top));
    rootStyle.setProperty('--host-safe-right', clampInsetPx(ctx.safeAreaInsets.right));
    rootStyle.setProperty('--host-safe-bottom', clampInsetPx(ctx.safeAreaInsets.bottom));
    rootStyle.setProperty('--host-safe-left', clampInsetPx(ctx.safeAreaInsets.left));
  }
  if (ctx.platform === 'mobile' || ctx.platform === 'desktop' || ctx.platform === 'web') {
    state.platform = ctx.platform;
    document.documentElement.dataset.platform = ctx.platform;
  }
  if (ctx.deviceCapabilities && typeof ctx.deviceCapabilities.touch === 'boolean') {
    document.documentElement.dataset.touch = ctx.deviceCapabilities.touch ? 'true' : 'false';
  }
}

function applyData(payload) {
  if (!payload || typeof payload !== 'object') return;
  state.data = payload;
  if (payload.initialTab) {
    state.view = normalizeView(payload.initialTab);
  }
  const lanes = payload.lanes?.lanes || [];
  if (!state.selectedLanePath || !lanes.some((l) => l.path === state.selectedLanePath)) {
    const firstNonMain = lanes.find((l) => !l.isMain && !l.prunable);
    state.selectedLanePath = firstNonMain?.path || lanes[0]?.path || '';
  }
  if (state.view === 'bot' && !getSelectedTask()) {
    state.view = 'boss';
    state.selectedTaskId = '';
  }
  render();
}

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    applyData(result.structuredContent);
  }
  syncAutoPoll();
};

app.onhostcontextchanged = (ctx) => {
  applyHostContext(ctx);
};

function canBackgroundPoll() {
  const activeTag = document.activeElement?.tagName;
  const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
  const hasOpenDraft =
    state.showGoalEditor ||
    state.showAddRepo ||
    state.showRedirectForm ||
    state.showUnblockForm ||
    state.showHandoffForm ||
    state.showNewLaneForm ||
    state.showPrForm ||
    state.showBotOverflowMenu ||
    state.showBotModal ||
    Boolean(state.memoryDrawerBotId) ||
    state.showRejectFixStrip ||
    state.lightboxProofIdx >= 0;
  return (
    !document.hidden &&
    !isTyping &&
    !hasOpenDraft &&
    !state.busyAction &&
    !state.verifyRunning &&
    !state.prSubmitting &&
    Boolean(state.data?.workspace)
  );
}

function syncAutoPoll() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (state.autoPoll && !document.hidden) {
    pollTimer = setInterval(() => {
      if (canBackgroundPoll()) {
        refreshWorkspace(state.data.workspace, { silent: true });
      }
    }, 10000);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  } else if (state.autoPoll) {
    if (canBackgroundPoll() && Date.now() - lastRefreshAt >= VISIBILITY_REFRESH_COOLDOWN_MS) {
      refreshWorkspace(state.data.workspace, { silent: true });
    }
    syncAutoPoll();
  }
});

function lockHttpSession(errorMsg = '') {
  state.httpToken = '';
  state.httpAuthRequired = true;
  state.httpAuthError = errorMsg;
  state.autoPoll = false;
  syncAutoPoll();
  state.data = null;
  state.review = null;
  state.doctor = null;
  state.telemetry = null;
  state.kbResults = null;
  state.lightboxProofIdx = -1;
  state.errorBanner = '';
  render();
}

async function callTool(name, args = {}) {
  if (state.transportMode === 'http') {
    const res = await fetch('/api/tool', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.httpToken}`,
      },
      body: JSON.stringify({ name, arguments: args }),
    });
    if (res.status === 401) {
      lockHttpSession(tr('errTokenExpired'));
      throw new Error(tr('errTokenReq'));
    }
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(payload?.error || `HTTP ${res.status}`);
    }
    const sc = payload?.structuredContent ?? payload;
    if (sc && sc.ok === false && sc.error) {
      throw new Error(sc.error);
    }
    return sc || null;
  }

  if (!state.connected) {
    if (window.__ADE_PREVIEW_HANDLERS__ && window.__ADE_PREVIEW_HANDLERS__[name]) {
      return window.__ADE_PREVIEW_HANDLERS__[name](args);
    }
    throw new Error(tr('errNotConnected'));
  }
  const res = await app.callServerTool({ name, arguments: args });
  const sc = res?.structuredContent;
  if (sc && sc.ok === false && sc.error) {
    throw new Error(sc.error);
  }
  return sc || null;
}

async function runExclusive(fn) {
  if (state.busyAction) return;
  state.busyAction = true;
  state.errorBanner = '';
  render();
  try {
    await fn();
  } catch (err) {
    state.errorBanner = err?.message || String(err);
    showToast(tr('errActionFailed', { msg: state.errorBanner }), 3600);
  } finally {
    state.busyAction = false;
    render();
  }
}

async function copyText(text, label = tr('toastCopiedDefault')) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    showToast(ok ? label : tr('toastCopyBlocked'));
  }
}

function hasConnectedRepo(d = state.data) {
  return Boolean(d?.workspace) && ((d?.workspaces || []).length > 0 || Boolean(d?.git?.isRepo));
}

function requireWorkspaceOrPrompt() {
  if (hasConnectedRepo()) return true;
  state.showAddRepo = true;
  render();
  showToast(tr('toastNeedRepo'), 3200);
  setTimeout(() => document.getElementById('repo-path-input')?.focus(), 40);
  return false;
}

async function refreshWorkspace(wsPath, { silent = false } = {}) {
  const mySeq = ++refreshSeq;
  lastRefreshAt = Date.now();
  if (!silent) state.errorBanner = '';
  try {
    const updated = await callTool('get_ade_state', {
      workspace: wsPath !== undefined ? wsPath : state.data?.workspace,
    });
    if (mySeq !== refreshSeq) return;
    if (updated) {
      applyData(updated);
      if (!silent) {
        showToast(hasConnectedRepo(updated) && updated.workspaceName ? tr('toastSynced', { name: updated.workspaceName }) : tr('toastSyncedNoRepo'));
      }
    }
  } catch (err) {
    if (mySeq !== refreshSeq) return;
    state.errorBanner = err.message;
    render();
    if (!silent) showToast(tr('toastSyncFail', { msg: err.message }));
  }
}

async function loadLaneReview(wtPath) {
  const ws = state.data?.workspace;
  const target = wtPath || state.selectedLanePath;
  if (!ws || !target) return;
  const mySeq = ++reviewSeq;
  state.selectedLanePath = target;
  state.reviewLoading = true;
  state.reviewGatesExpanded = false;
  state.showDiffDetails = false;
  state.lightboxProofIdx = -1;
  state.showPrForm = false;
  state.showRejectFixStrip = false;
  state.rejectReasonDraft = '';
  state.rejectRememberRule = false;
  state.errorBanner = '';
  render();
  try {
    const res = await callTool('inspect_lane_review', { workspace: ws, worktreePath: target });
    if (mySeq !== reviewSeq) return;
    state.review = res;
  } catch (err) {
    if (mySeq !== reviewSeq) return;
    state.review = null;
    state.errorBanner = err.message;
  } finally {
    if (mySeq === reviewSeq) {
      state.reviewLoading = false;
      render();
    }
  }
}

async function launchBackgroundWithFallback({ promptText, taskId = '', title = '', model = 'flash', role = 'coder' }) {
  const cleanPrompt = String(promptText || '').trim();
  if (!cleanPrompt) throw new Error(tr('toastNeedMission'));

  try {
    const serverRes = await callTool('launch_background_session', {
      title: title || 'ADE Bot',
      prompt: cleanPrompt,
      model,
      tags: ['ade', role, taskId].filter(Boolean),
      taskId: taskId || undefined,
    });
    if (serverRes?.ok && serverRes.conversationId) {
      return { mode: 'conversation_service', conversationId: serverRes.conversationId };
    }
  } catch {
    // fall through to native MCP App background message
  }

  if (state.canSendMessage && state.connected) {
    try {
      const sendRes = await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: cleanPrompt }],
        _meta: { 'com.google.antigravity/message': { target: 'new' } },
      });
      const convId = sendRes?._meta?.['com.google.antigravity/message']?.conversationId;
      if (convId && taskId) {
        try {
          await callTool('ledger_link_session', {
            taskId,
            conversationId: String(convId),
            note: `Dispatched ${roleNameOf(role)}`,
          });
        } catch {
          // non-fatal
        }
      }
      return { mode: 'host_background', conversationId: convId ? String(convId) : '' };
    } catch {
      // fall through
    }
  }

  await copyText(cleanPrompt, tr('toastCopiedDefault'));
  return { mode: 'clipboard', conversationId: '' };
}

function resolveRequestedRole(cleanMission) {
  if (state.manualRole) return state.manualRole;
  if (state.selectedMode === 'bug') return 'debugger';
  if (state.selectedMode === 'feature-ui') {
    if (/(ui|ux|介面|界面|排版|樣式|css|設計|視覺|動畫|手機版|responsive|button|theme|深色|按鈕)/i.test(cleanMission)) {
      return 'ui';
    }
    return 'coder';
  }
  return 'auto';
}

async function dispatchFromBoss(overrideRole = '') {
  const d = state.data;
  if (!requireWorkspaceOrPrompt()) return;
  if (d.contextBus?.mainGoal?.bossPaused) {
    showToast(tr('toastGlobalStopOn'));
    return;
  }
  const cleanMission = state.missionInput.trim();
  if (!cleanMission) {
    showToast(tr('toastNeedMission'));
    document.getElementById('boss-mission-input')?.focus();
    return;
  }

  await runExclusive(async () => {
    const roleToSpawn = overrideRole || resolveRequestedRole(cleanMission);

    const ownedFiles = state.composerOwned
      ? state.composerOwned.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
      : [];
    const customChecklist = state.composerChecklistText
      ? state.composerChecklistText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
      : undefined;

    const previewCompiled = await callTool('compile_bot_prompt', {
      workspace: d.workspace,
      role: roleToSpawn,
      mission: cleanMission,
    });
    const finalRole = previewCompiled?.role || (roleToSpawn === 'auto' ? 'coder' : roleToSpawn);
    const roleInfo = getRoleInfo(finalRole);
    const localizedRole = getBotDisplayName(roleInfo);
    const localizedShort = getBotShortName(roleInfo);

    let task = null;
    let worktreePath = d.workspace;
    let branch = d.git?.branch || '';

    if (roleInfo.needsLane && !roleInfo.readOnly && d.lanes?.isRepo) {
      const slug = slugify(`${finalRole}-${cleanMission}`, 'bot');
      const laneRes = await callTool('create_worktree_lane', {
        workspace: d.workspace,
        slug,
        copyDeps: state.composerCopyDeps,
        createTask: true,
        taskTitle: cleanMission,
        botRole: finalRole,
        botModel: roleInfo.modelRoute || roleInfo.fallbackModel || roleInfo.tier,
        ownedFiles,
        checklist: customChecklist,
      });
      task = laneRes.linkedTask;
      worktreePath = laneRes.lane.path;
      branch = laneRes.lane.branch;
      state.selectedLanePath = worktreePath;
    } else {
      const targetLane =
        finalRole === 'redteam' || finalRole === 'shipper' || roleInfo.readOnly
          ? (d.lanes?.lanes || []).find((l) => l.path === state.selectedLanePath) ||
            (d.lanes?.lanes || []).find((l) => !l.isMain && !l.prunable)
          : null;
      worktreePath = targetLane?.path || d.workspace;
      branch = targetLane?.branch || d.git?.branch || '';
      const up = await callTool('ledger_upsert_task', {
        workspace: d.workspace,
        title: cleanMission,
        botRole: finalRole,
        botModel: roleInfo.modelRoute || roleInfo.fallbackModel || roleInfo.tier,
        worktreePath: roleInfo.readOnly ? '' : worktreePath,
        reviewTargetLane: roleInfo.readOnly ? worktreePath : '',
        branch,
        ownedFiles,
        checklist: customChecklist,
      });
      task = up.task;
    }

    if (!d.contextBus?.mainGoal?.title) {
      await callTool('boss_set_main_goal', {
        workspace: d.workspace,
        title: cleanMission.slice(0, 140),
        focusLock: true,
      });
    }

    const compiled = await callTool('compile_bot_prompt', {
      workspace: d.workspace,
      taskId: task?.id,
      role: finalRole,
      mission: cleanMission,
      worktreePath,
      branch,
    });

    const launch = await launchBackgroundWithFallback({
      promptText: compiled.prompt,
      taskId: task?.id || '',
      title: `${localizedShort} · ${cleanMission.slice(0, 42)}`,
      model: compiled.model || roleInfo.tier,
      role: finalRole,
    });

    state.missionInput = '';
    state.composerOwned = '';
    state.composerChecklistText = '';
    state.newChecklistText = '';
    state.showAdvancedComposer = false;
    await refreshWorkspace(d.workspace, { silent: true });

    if (task?.id) {
      state.selectedTaskId = task.id;
      state.justDispatchedTaskId = task.id;
      state.view = 'bot';
    }

    const modeMsg =
      launch.mode === 'conversation_service'
        ? tr('toastDispatchedBg', { role: localizedRole, tok: compiled.estTokens })
        : launch.mode === 'host_background'
          ? tr('toastDispatchedHost', { role: localizedRole })
          : tr('toastDispatchedCopy', { role: localizedRole });
    showToast(modeMsg, 2000);
  });
}

async function submitInlineUnblock(taskId) {
  const ws = state.data?.workspace;
  if (!ws || !taskId) return;
  const hint = String(state.inlineHints[taskId] || '').trim();
  const rememberRule = Boolean(state.inlineRemember[taskId]);
  if (!hint) {
    showToast(tr('toastUnblockReq'));
    const escId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(taskId) : taskId;
    rootEl.querySelector(`[data-inline-unblock-input="${escId}"]`)?.focus();
    return;
  }
  const taskObj = (state.data?.ledger?.tasks || []).find((x) => x.id === taskId);
  const botId = resolveTaskBotId(taskObj);
  await runExclusive(async () => {
    await callTool('boss_control_bot', { taskId, action: 'unblock', notes: hint });
    if (rememberRule) {
      await callTool('add_bot_lesson', {
        botId,
        text: hint,
        source: 'unlock',
        humanConfirmed: true,
      });
    }
    delete state.inlineHints[taskId];
    delete state.inlineRemember[taskId];
    await refreshWorkspace(ws, { silent: true });
    showToast(rememberRule ? tr('toastLessonSaved', { name: getBotShortName(botId) }) : tr('toastUnblocked'));
  });
}

async function openMemoryDrawer(botId) {
  if (!botId) return;
  state.memoryDrawerBotId = botId;
  state.memoryLoading = true;
  state.memoryData = null;
  state.newLessonDraft = '';
  state.editingLessonId = '';
  state.editingLessonText = '';
  state.confirmDeleteLessonId = '';
  render();
  try {
    const res = await callTool('list_bot_memory', { botId });
    if (state.memoryDrawerBotId !== botId) return;
    state.memoryData = res;
    state.memoryPlaybookDraft = res?.playbook || '';
  } catch (err) {
    state.errorBanner = err?.message || String(err);
  } finally {
    state.memoryLoading = false;
    render();
  }
}

function openCreateBotModal(editBot = null) {
  state.showBotModal = true;
  state.botModalEditId = editBot?.id || '';
  state.botFormName = editBot?.name || '';
  state.botFormSpecialty = editBot?.specialty || editBot?.summary || '';
  state.botFormRoute = editBot?.modelRoute || 'helium';
  state.botFormReadOnly = Boolean(editBot?.readOnly);
  state.botFormAvatar = editBot?.avatarStyle || 'visor';
  state.botFormAccent = editBot?.accentColor || '#5e6ad2';
  state.botFormPlaybook = editBot?.playbook || '';
  state.botPreviewState = 'idle';
  render();
}

async function openFileInPane(fileUri) {
  if (!fileUri) return;
  if (state.transportMode === 'http') {
    await copyText(fileUri.replace(/^file:\/\//, ''), tr('toastCopiedPath'));
    return;
  }
  if (!state.connected) {
    showToast(tr('toastPreviewFile', { uri: fileUri }));
    return;
  }
  try {
    const res = await app.request(
      {
        method: 'com.google.antigravity/toggle-aux-pane',
        params: { tabType: 'fileView', uri: fileUri },
      },
      z.object({ isError: z.boolean().optional() }).passthrough()
    );
    if (res?.isError) {
      await copyText(fileUri.replace(/^file:\/\//, ''), tr('toastCopiedPath'));
    }
  } catch {
    await copyText(fileUri.replace(/^file:\/\//, ''), tr('toastCopiedPath'));
  }
}

async function attachReviewContext() {
  const rev = state.review;
  if (!rev) return;
  if (!state.canUpdateContext || !state.connected) {
    await copyText(rev.diffStat || rev.branch, tr('toastNoContextSupport'));
    return;
  }
  const safeFiles = (rev.allTouchedFiles || [])
    .filter((f) => !(rev.sensitiveHits || []).includes(f.path))
    .slice(0, 15)
    .map((f) => `${f.status} ${f.path}`);
  const summaryText = [
    tr('reviewSummaryHeader', { branch: rev.branch, base: rev.baseBranch }),
    tr('reviewSummaryWorktree', { path: rev.worktreePath }),
    tr('reviewSummaryFiles', { n: safeFiles.length, files: safeFiles.join(', ') || tr('labelNone') }),
    tr('reviewSummaryJobs', { n: rev.pendingChecklistCount || 0 }),
    tr('reviewSummaryOwn', { list: rev.ownershipViolations?.length ? rev.ownershipViolations.join(', ') : tr('labelNone') }),
    tr('reviewSummarySecrets', { status: rev.sensitiveHits?.length ? rev.sensitiveHits.join(', ') : tr('labelPass') }),
    tr('reviewSummaryProofs', { n: rev.visualProofs?.length || 0 }),
    rev.effectiveVerify
      ? tr('reviewSummaryVerifyOk', {
          status: rev.effectiveVerify.ok ? 'PASSED' : 'FAILED',
          cmd: rev.effectiveVerify.cmd,
          sync: rev.verifyFreshForHead ? tr('labelYes') : tr('labelNo'),
        })
      : tr('reviewSummaryVerifyNone'),
  ].join('\n');

  try {
    await app.updateModelContext({
      content: [
        {
          type: 'text',
          text: summaryText,
          _meta: {
            'com.google.antigravity/ui': {
              label: `Red-Team: ${rev.branch}`,
              description: tr('reviewBadgeDesc', {
                n: safeFiles.length,
                v: rev.verifyFreshForHead ? tr('reviewBadgeVerifyYes') : tr('reviewBadgeVerifyNo'),
              }),
            },
          },
        },
      ],
    });
    showToast(tr('toastContextAttached', { branch: rev.branch }));
  } catch (err) {
    showToast(tr('toastAttachFail', { msg: err.message }));
  }
}

/* ==================== Render Helpers ==================== */
function botStatusDotClass(task) {
  if (isTaskSpinOrBreaker(task)) return 'dot dot-err';
  if (task.controlState === 'paused' || task.controlState === 'recalled') return 'dot dot-warn';
  if (['verified', 'blind_reviewed'].includes(task.status)) return 'dot dot-ok';
  if (task.status === 'running') return 'dot dot-pulse';
  return 'dot dot-accent';
}

function renderDiffHtml(patch) {
  if (!patch || !patch.trim()) {
    return `<div class="empty">${esc(tr('emptyDiff'))}</div>`;
  }
  const lines = patch.split('\n').slice(0, 420);
  const html = lines
    .map((ln) => {
      let cls = 'diff-line';
      if (ln.startsWith('+++') || ln.startsWith('---') || ln.startsWith('diff --git')) cls += ' diff-meta';
      else if (ln.startsWith('@@')) cls += ' diff-hunk';
      else if (ln.startsWith('+')) cls += ' diff-add';
      else if (ln.startsWith('-')) cls += ' diff-del';
      return `<span class="${cls}">${esc(ln)}</span>`;
    })
    .join('');
  return `<div class="diff-view">${html}</div>`;
}

function computeWorkflowStepIndex(task) {
  if (!task) return 0;
  if (['merged', 'draft_pr_ready', 'blind_reviewed', 'verified'].includes(task.status)) return 3;
  const doneCount = (task.checklist || []).filter((c) => c.done).length;
  if (task.status === 'running' && doneCount > 0) return 2;
  if (task.status === 'running') return 1;
  return 0;
}

/* ==================== Left Sidebar & Slim Focus Top Bar ==================== */
function renderSidebar(d) {
  const activeBots = getActiveTasks();
  const readyCount = d.kpis?.readyToShip || 0;
  const catalog = d.botCatalog || [];
  const activeSquadCount = Array.isArray(d.activeSquad) ? d.activeSquad.length : catalog.length;
  const isPausedAll = Boolean(d.contextBus?.mainGoal?.bossPaused);
  const totalTools = 33;
  const roTools = 9;

  return `
    <aside class="sidebar" aria-label="${esc(tr('sidebarAria'))}">
      <div class="brand-row">
        <div class="brand-mark">
          <div class="brand-logo">${icon('crown', 16)}</div>
          <div class="brand-text" style="min-width:0;">
            <div class="brand-title">${esc(tr('brandTitle'))}</div>
            <div class="brand-ver">${esc(tr('brandSub', { ver: d.version || '3.2.0' }))}</div>
          </div>
        </div>
        <div class="row-wrap" style="gap:2px;flex-shrink:0;">
          <button type="button" class="btn btn-icon btn-ghost add-repo-rail-btn" data-action="toggle-add-repo" title="${esc(tr('addRepoTitle'))}" aria-label="${esc(tr('addRepoTitle'))}">
            ${icon('plus', 14)}
          </button>
          <button type="button" class="btn btn-icon btn-ghost" data-action="toggle-sidebar" title="${esc(state.sidebarCollapsed ? tr('expandSidebar') : tr('collapseSidebar'))}" aria-label="${esc(state.sidebarCollapsed ? tr('expandSidebar') : tr('collapseSidebar'))}">
            ${icon('panel-left', 15)}
          </button>
        </div>
      </div>

      <div class="ws-picker">
        <select class="ws-select" id="ws-select" aria-label="${esc(tr('switchRepo'))}">
          ${
            (d.workspaces || []).length === 0
              ? `<option value="" selected disabled>${esc(tr('noRepoOption'))}</option>`
              : (d.workspaces || [])
                  .map((w) => `<option value="${esc(w.path)}" ${w.active ? 'selected' : ''}>${esc(w.name)}${w.branch ? ` (${esc(w.branch)})` : ''}</option>`)
                  .join('')
          }
        </select>
      </div>

      <nav class="nav-section" aria-label="${esc(tr('sidebarAria'))}">
        <button type="button" class="nav-item ${state.view === 'boss' ? 'active' : ''}" data-nav="boss" title="${esc(tr('navMission'))}">
          ${icon('target', 15)}
          <span class="nav-item-text">${esc(tr('navMission'))}</span>
          <span class="pill num">${fmtNum(activeBots.length)}</span>
        </button>
        <button type="button" class="nav-item ${state.view === 'ops' ? 'active' : ''}" data-nav="ops" title="${esc(tr('navWorktrees'))}">
          ${icon('git-branch', 15)}
          <span class="nav-item-text">${esc(tr('navWorktrees'))}</span>
          ${d.kpis?.orphanLanes > 0 ? `<span class="pill pill-warn num">${fmtNum(d.kpis.orphanLanes)}</span>` : `<span class="pill num">${fmtNum(d.kpis?.activeLanes || 0)}</span>`}
        </button>
        <button type="button" class="nav-item ${state.view === 'review' ? 'active' : ''}" data-nav="review" title="${esc(tr('navShipQueue'))}">
          ${icon('git-pr', 15)}
          <span class="nav-item-text">${esc(tr('navShipQueue'))}</span>
          ${readyCount > 0 ? `<span class="pill pill-ok num">${fmtNum(readyCount)}</span>` : '<span class="pill num">0</span>'}
        </button>
        <button type="button" class="nav-item ${state.view === 'crew' || state.view === 'bot' ? 'active' : ''}" data-nav="crew" title="${esc(tr('navBotSquad'))}">
          ${icon('users', 15)}
          <span class="nav-item-text">${esc(tr('navBotSquad'))}</span>
          <span class="pill num">${fmtNum(activeSquadCount)}/${fmtNum(catalog.length)}</span>
        </button>
      </nav>

      <div class="nav-section" style="flex:1; min-height:0;">
        <div class="nav-label">
          <span>${esc(tr('botTeam'))} (<span class="num">${fmtNum(activeBots.length)}</span>)</span>
          <button type="button" class="btn btn-sm btn-ghost" data-action="focus-composer" title="${esc(tr('dispatchBtn'))}">${esc(tr('dispatchShort'))}</button>
        </div>
        <div class="bot-roster">
          ${
            activeBots.length === 0
              ? `<div class="empty" style="padding:14px 6px;">${tr('emptyRoster').split('<br>').map(esc).join('<br>')}</div>`
              : activeBots
                  .map((t) => {
                    const botId = resolveTaskBotId(t);
                    const role = getRoleInfo(botId);
                    const animState = resolveBotAnimState(t, isPausedAll);
                    const totalJ = (t.checklist || []).length;
                    const doneJ = (t.checklist || []).filter((c) => c.done).length;
                    const isSel = state.view === 'bot' && state.selectedTaskId === t.id;
                    return `
                      <button type="button" class="roster-bot ${isSel ? 'active' : ''}" data-open-bot="${esc(t.id)}" title="${esc(t.title)}">
                        ${botAvatar(role, animState, 22)}
                        <span class="roster-bot-main">
                          <span class="roster-bot-title">${esc(t.title)}</span>
                          <span class="roster-bot-sub">
                            <span>${esc(getBotShortName(role))}</span>
                            ${totalJ > 0 ? `<span class="num">${doneJ}/${totalJ}</span>` : ''}
                            ${t.controlState === 'paused' ? `<span>${esc(tr('pausedSuffix'))}</span>` : ''}
                          </span>
                        </span>
                      </button>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>

      <div class="sidebar-bottom">
        <div class="sidebar-auto-card" title="${esc(tr('autoModeTitle'))}">
          <span class="dot dot-ok"></span>
          <span class="sidebar-auto-text">
            <span class="sidebar-auto-title">${esc(tr('autoModeTitle'))}</span>
            <span class="sidebar-auto-sub">${esc(tr('autoModeSub', { ro: roTools, total: totalTools }))}</span>
          </span>
        </div>
        <div class="sidebar-util-row">
          <div class="sidebar-lang-wrap">
            <select class="lang-select" id="lang-select" aria-label="${esc(tr('switchLang'))}" title="${esc(tr('switchLang'))}">
              ${SUPPORTED_LOCALES.map(
                (loc) => `<option value="${loc}" title="${esc(LOCALE_NAMES[loc])}" ${loc === state.locale ? 'selected' : ''}>${esc(LOCALE_SHORT_LABELS[loc])} · ${esc(LOCALE_NAMES[loc].split('（')[0])}</option>`
              ).join('')}
            </select>
          </div>
          <button
            type="button"
            class="btn btn-icon btn-ghost"
            id="theme-toggle-btn"
            data-action="toggle-theme"
            title="${esc(state.theme === 'light' ? tr('themeToggleDark') : tr('themeToggleLight'))}"
            aria-label="${esc(state.theme === 'light' ? tr('themeToggleDark') : tr('themeToggleLight'))}"
          >
            ${icon(state.theme === 'light' ? 'moon' : 'sun', 15)}
          </button>
        </div>
      </div>
    </aside>
  `;
}

function renderSlimFocusTopbar(d) {
  const bus = d.contextBus || {};
  const goal = bus.mainGoal || {};
  const digest = bus.repoDigest || {};
  const autopilot = bus.autopilot || {};
  const isPausedAll = Boolean(goal.bossPaused);
  const goalText = isPausedAll
    ? tr('goalPausedBar', { title: goal.title || tr('goalPausedDefault') })
    : goal.title || tr('goalEmptyBar');

  return `
    <header class="focus-topbar ${isPausedAll ? 'paused' : ''}" aria-label="${esc(tr('topbarAria'))}">
      <select class="ws-select-mobile" id="ws-select-mobile" aria-label="${esc(tr('switchRepo'))}">
        ${
          (d.workspaces || []).length === 0
            ? `<option value="" selected disabled>${esc(tr('noRepoOption'))}</option>`
            : (d.workspaces || [])
                .map((w) => `<option value="${esc(w.path)}" ${w.active ? 'selected' : ''}>${esc(w.name)}</option>`)
                .join('')
        }
      </select>

      ${
        hasConnectedRepo(d)
          ? `<span class="pill mono repo-chip" title="${esc(d.workspace)}">
              ${icon('git-branch', 12)} ${esc(d.workspaceName || d.workspace)}
            </span>`
          : `<button type="button" class="pill repo-chip repo-chip-empty" data-action="toggle-add-repo" title="${esc(tr('addRepoTitle'))}">
              ${icon('plus', 12)} ${esc(tr('noRepoChip'))}
            </button>`
      }

      <button
        type="button"
        class="focus-goal-btn ${isPausedAll ? 'paused' : ''}"
        data-action="toggle-goal-editor"
        aria-expanded="${state.showGoalEditor ? 'true' : 'false'}"
        title="${esc(goal.title ? tr('goalTooltipEdit', { title: goal.title }) : tr('goalTooltipSet'))}"
      >
        <span class="focus-goal-icon">${icon(isPausedAll ? 'stop' : goal.focusLock !== false ? 'lock' : 'unlock', 13)}</span>
        <span class="focus-goal-text ${goal.title || isPausedAll ? '' : 'focus-goal-placeholder'}">${esc(goalText)}</span>
        ${autopilot.enabled ? `<span class="pill pill-accent autopilot-topbar-pill" style="padding:1px 6px;font-size:10.5px;">${icon('zap', 11)} ${esc(tr('autopilotPill'))}</span>` : ''}
        ${digest.summary ? `<span class="digest-dot" title="${esc(tr('digestActiveTitle'))}"></span>` : ''}
      </button>

      <div class="topbar-actions">
        <select class="lang-select mobile-topbar-lang" id="lang-select-mobile" aria-label="${esc(tr('switchLang'))}" title="${esc(tr('switchLang'))}">
          ${SUPPORTED_LOCALES.map(
            (loc) => `<option value="${loc}" title="${esc(LOCALE_NAMES[loc])}" ${loc === state.locale ? 'selected' : ''}>${esc(LOCALE_SHORT_LABELS[loc])}</option>`
          ).join('')}
        </select>
        <button
          type="button"
          class="btn btn-icon btn-ghost"
          id="refresh-btn"
          title="${esc(tr('syncTitle'))}"
          aria-label="${esc(tr('syncTitle'))}"
          ${state.busyAction ? 'disabled' : ''}
        >
          ${icon('refresh', 15)}
        </button>
        <button
          type="button"
          class="btn btn-icon ${isPausedAll ? 'btn-ok' : 'btn-danger'}"
          id="emergency-stop-btn"
          title="${esc(isPausedAll ? tr('resumeAllTitle') : tr('stopAllTitle'))}"
          aria-label="${esc(isPausedAll ? tr('resumeAllTitle') : tr('stopAllTitle'))}"
          aria-pressed="${isPausedAll ? 'true' : 'false'}"
          ${state.busyAction ? 'disabled' : ''}
        >
          ${icon(isPausedAll ? 'play' : 'stop', 15)}
        </button>
        ${
          state.transportMode === 'http'
            ? `<button type="button" class="btn btn-icon btn-ghost" data-action="lock-http-session" title="${esc(tr('lockUiTitle'))}" aria-label="${esc(tr('lockUiTitle'))}">${icon('lock', 15)}</button>`
            : ''
        }
      </div>
    </header>
  `;
}

function renderMobileBottomNav(d) {
  const activeBots = getActiveTasks();
  const readyCount = d.kpis?.readyToShip || 0;
  const spinAlertCount = activeBots.filter((t) => isTaskSpinOrBreaker(t)).length;
  const crewBadgePop = activeBots.length > 0 ? consumeOneShotClass(`nav-crew:${activeBots.length}:${spinAlertCount}`, 'is-badge-pop') : '';
  const readyBadgePop = readyCount > 0 ? consumeOneShotClass(`nav-ready:${readyCount}`, 'is-badge-pop') : '';
  const isCrewActive = state.view === 'crew' || state.view === 'bot';

  return `
    <nav class="mobile-bottom-nav" aria-label="${esc(tr('mobileNavAria'))}">
      <button type="button" class="mobile-tab-btn ${state.view === 'boss' ? 'active' : ''}" data-nav="boss" aria-current="${state.view === 'boss' ? 'page' : 'false'}">
        ${icon('target', 18)}
        <span>${esc(tr('navMission'))}</span>
      </button>
      <button type="button" class="mobile-tab-btn ${state.view === 'ops' ? 'active' : ''}" data-nav="ops" aria-current="${state.view === 'ops' ? 'page' : 'false'}">
        ${icon('git-branch', 18)}
        <span>${esc(tr('navWorktrees'))}</span>
      </button>
      <button type="button" class="mobile-tab-btn ${state.view === 'review' ? 'active' : ''}" data-nav="review" aria-current="${state.view === 'review' ? 'page' : 'false'}">
        ${icon('git-pr', 18)}
        <span>${esc(tr('navReview'))}</span>
        ${readyCount > 0 ? `<span class="mobile-tab-badge ok ${readyBadgePop}">${fmtNum(readyCount)}</span>` : ''}
      </button>
      <button type="button" class="mobile-tab-btn ${isCrewActive ? 'active' : ''}" data-nav="crew" aria-current="${isCrewActive ? 'page' : 'false'}">
        ${icon('users', 18)}
        <span>${esc(tr('navSquadShort'))}</span>
        ${
          activeBots.length > 0
            ? `<span class="mobile-tab-badge ${spinAlertCount > 0 ? 'err' : ''} ${crewBadgePop}">${fmtNum(activeBots.length)}</span>`
            : ''
        }
      </button>
    </nav>
  `;
}

/* ==================== Exception-First Focus Inbox Helpers ==================== */
function renderNeedsYouCard(t) {
  const botId = resolveTaskBotId(t);
  const role = getRoleInfo(botId);
  const rShort = getBotShortName(role);
  const animState = resolveBotAnimState(t, Boolean(state.data?.contextBus?.mainGoal?.bossPaused));
  const totalJ = (t.checklist || []).length;
  const doneJ = (t.checklist || []).filter((c) => c.done).length;
  const isSpin = t.controlState === 'paused' && t.pauseReason === 'empty_movement_detected';
  const isLoopCap = t.controlState === 'paused' && t.pauseReason === 'autopilot_loop_limit';
  const isBreaker = t.retryCount >= t.maxRetries;
  const isReady = isTaskReadyToReview(t);
  const attnKey = `attn:${t.id}:${t.controlState}:${t.pauseReason || ''}:${t.status}`;
  const nudgeCls = consumeOneShotClass(attnKey, 'is-nudge');
  const badgePopCls = consumeOneShotClass(`badge:${attnKey}`, 'is-badge-pop');

  if (isSpin || isLoopCap || isBreaker) {
    const badgeText = isLoopCap ? tr('badgeLoopCap') : isSpin ? tr('badgeSpinPaused') : tr('badgeBreaker');
    const reasonText = isLoopCap
      ? tr('reasonLoopCap', { count: t.autoRelay?.loopCount || 0, max: t.autoRelay?.maxAutoLoops || 2 })
      : isSpin
        ? tr('reasonSpin', { count: t.idleGuard?.noProgressStreak || 0, max: t.idleGuard?.maxNoProgress || 2 })
        : tr('reasonBreaker', { count: t.retryCount, max: t.maxRetries });
    return `
      <article class="attention-card is-spin ${nudgeCls}">
        <div class="attention-top">
          <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
            ${botAvatar(role, 'spin', 36)}
            <div class="attention-main">
              <div class="attention-meta">
                <span class="pill">${esc(rShort)}</span>
                <span class="pill pill-err ${badgePopCls}">${esc(badgeText)}</span>
                ${totalJ > 0 ? `<span class="num">${esc(tr('jobsCount', { done: doneJ, total: totalJ }))}</span>` : ''}
              </div>
              <div class="attention-title">${esc(t.title)}</div>
              <div class="subtle" style="font-size:12px;">${esc(reasonText)}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" data-open-bot="${esc(t.id)}">${esc(tr('detailsBtn'))}</button>
        </div>

        <div class="inline-unblock-row">
          <input
            type="text"
            class="input inline-unblock-input"
            data-inline-unblock-input="${esc(t.id)}"
            value="${esc(state.inlineHints[t.id] || '')}"
            placeholder="${esc(tr('inlineHintPlaceholder'))}"
            aria-label="${esc(tr('unblockHintLabel'))}: ${esc(t.title)}"
          />
          <button
            type="button"
            class="btn btn-warn"
            data-inline-unblock-submit="${esc(t.id)}"
            ${state.busyAction ? 'disabled' : ''}
          >
            ${icon('unlock', 14)} ${esc(tr('unblockBtn'))}
          </button>
        </div>
        <label class="remember-rule-row">
          <input type="checkbox" data-inline-remember="${esc(t.id)}" ${state.inlineRemember[t.id] ? 'checked' : ''} />
          <span>${esc(tr('rememberRuleLabel', { name: rShort }))}</span>
        </label>
      </article>
    `;
  }

  if (isReady) {
    const isRedApproved = t.status === 'blind_reviewed';
    return `
      <article class="attention-card is-ready ${nudgeCls}">
        <div class="attention-top" style="align-items:center;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
            ${botAvatar(role, 'celebrate', 34)}
            <div class="attention-main">
              <div class="attention-meta">
                <span class="pill">${esc(rShort)}</span>
                <span class="pill pill-ok ${badgePopCls}">${esc(isRedApproved ? tr('badgeRedApproved') : tr('badgeVerifyGreen'))}</span>
                ${totalJ > 0 ? `<span class="num">${esc(tr('jobsDoneCount', { done: doneJ, total: totalJ }))}</span>` : ''}
              </div>
              <div class="attention-title">${esc(t.title)}</div>
            </div>
          </div>
          <div class="row-wrap" style="flex-shrink:0;">
            ${
              t.worktreePath
                ? `<button type="button" class="btn btn-primary" data-inspect-lane="${esc(t.worktreePath)}">${icon('git-pr', 14)} ${esc(tr('shipNowBtn'))}</button>`
                : `<button type="button" class="btn btn-primary" data-open-bot="${esc(t.id)}">${icon('arrow-right', 14)} ${esc(tr('viewResultBtn'))}</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  // Manually paused or recalled
  const ctrl = CONTROL_META[t.controlState] || CONTROL_META.paused;
  return `
    <article class="attention-card is-paused ${nudgeCls}">
      <div class="attention-top" style="align-items:center;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          ${botAvatar(role, animState, 32)}
          <div class="attention-main">
            <div class="attention-meta">
              <span class="pill">${esc(rShort)}</span>
              <span class="${ctrl.cls} ${badgePopCls}">${esc(ctrlLabel(t.controlState))}</span>
              ${totalJ > 0 ? `<span class="num">${esc(tr('jobsCount', { done: doneJ, total: totalJ }))}</span>` : ''}
            </div>
            <div class="attention-title">${esc(t.title)}</div>
          </div>
        </div>
        <div class="row-wrap" style="flex-shrink:0;">
          <button type="button" class="btn btn-ok" data-bot-action="resume" data-task-id="${esc(t.id)}" ${state.busyAction ? 'disabled' : ''}>
            ${icon('play', 14)} ${esc(tr('resumeBtn'))}
          </button>
          <button type="button" class="btn btn-ghost" data-open-bot="${esc(t.id)}">${esc(tr('detailsBtn'))}</button>
        </div>
      </div>
    </article>
  `;
}

function renderHealthyLiveRow(t) {
  const botId = resolveTaskBotId(t);
  const role = getRoleInfo(botId);
  const animState = resolveBotAnimState(t, Boolean(state.data?.contextBus?.mainGoal?.bossPaused));
  const st = STATUS_META[t.status] || { cls: 'pill' };
  const stLabel = statusLabel(t.status);
  const totalJ = (t.checklist || []).length;
  const doneJ = (t.checklist || []).filter((c) => c.done).length;
  const pct = totalJ > 0 ? Math.round((doneJ / totalJ) * 100) : t.status === 'draft_pr_ready' ? 100 : 25;
  const isRunning = t.status === 'running' && t.controlState === 'active';
  const stepIdx = computeWorkflowStepIndex(t);
  const nextUndone = (t.checklist || []).find((c) => !c.done);
  const stepLabel = nextUndone?.text || (isTradZhLocale() ? role.workflow?.[stepIdx] : '') || stLabel;
  const stepFadeCls = consumeOneShotClass(`step:${t.id}:${stepLabel}`, 'step-crossfade');
  const springCls = state.justDispatchedTaskId === t.id ? consumeOneShotClass(`spring-row:${t.id}`, 'is-spring-enter') : '';

  return `
    <button type="button" class="live-row ${springCls}" data-open-bot="${esc(t.id)}">
      ${botAvatar(role, animState, 26)}
      <span class="live-row-role">${esc(getBotShortName(role))}</span>
      <span class="live-row-main">
        <span class="live-row-title">${esc(t.title)}</span>
        ${isRunning ? `<span class="live-row-step"><span class="${stepFadeCls}">${esc(tr('runningStepPrefix', { step: stepLabel }))}</span></span>` : ''}
      </span>
      <span class="live-row-right">
        ${
          totalJ > 0
            ? `
          <span class="mini-progress" aria-hidden="true">
            <span class="mini-progress-fill ${isRunning ? 'is-running' : ''} ${pct === 100 ? 'ok' : ''}" style="width:${Math.max(pct, isRunning ? 18 : pct)}%;"></span>
          </span>
          <span class="subtle num" style="font-size:12px;">${doneJ}/${totalJ}</span>
        `
            : ''
        }
        <span class="${st.cls}">${esc(stLabel)}</span>
        <span class="subtle">${icon('arrow-right', 13)}</span>
      </span>
    </button>
  `;
}

function renderFocusInboxSections(activeBots, { showPollToggle = true, onboarding = false } = {}) {
  const { needsYou, runningHealthy } = splitInboxTasks(activeBots);

  if (activeBots.length === 0) {
    if (onboarding && !hasConnectedRepo()) {
      return `
        <section class="onboarding-empty-card" aria-label="${esc(tr('emptyRepoTitle'))}">
          <div class="onboarding-bots-row" aria-hidden="true">
            ${botAvatar({ avatarStyle: 'crown', accentColor: '#5e6ad2' }, 'thinking', 40)}
            ${botAvatar({ avatarStyle: 'visor', accentColor: '#22c55e' }, 'working', 46)}
            ${botAvatar({ avatarStyle: 'shield', accentColor: '#38bdf8' }, 'idle', 40)}
          </div>
          <h2 class="onboarding-empty-title">${esc(tr('emptyRepoTitle'))}</h2>
          <p class="onboarding-empty-desc">${esc(tr('emptyRepoDesc'))}</p>
          <div class="onboarding-actions">
            <button type="button" class="btn btn-primary" data-action="toggle-add-repo">
              ${icon('plus', 14)} ${esc(tr('emptyRepoCta'))}
            </button>
            <button type="button" class="btn" data-nav="crew">
              ${icon('users', 14)} ${esc(tr('emptyRepoSquadCta'))}
            </button>
          </div>
        </section>
      `;
    }
    if (onboarding && hasConnectedRepo()) {
      return `
        <section class="ready-bots-strip" aria-label="${esc(tr('emptyInbox'))}">
          <div class="ready-bots-avatars" aria-hidden="true">
            ${botAvatar({ avatarStyle: 'crown', accentColor: '#5e6ad2' }, 'idle', 30)}
            ${botAvatar({ avatarStyle: 'visor', accentColor: '#22c55e' }, 'working', 30)}
            ${botAvatar({ avatarStyle: 'shield', accentColor: '#38bdf8' }, 'idle', 30)}
          </div>
          <div class="ready-bots-text">
            <div class="ready-bots-title">${esc(tr('emptyInbox'))}</div>
            <div class="ready-bots-sub">${esc(tr('emptyReadyHint'))}</div>
          </div>
        </section>
      `;
    }
    return `
      <div class="live-list">
        <div class="empty">${esc(tr('emptyInbox'))}</div>
      </div>
    `;
  }

  return `
    ${
      needsYou.length > 0
        ? `
      <section class="inbox-section" aria-label="${esc(tr('needsYouTitle'))}">
        <div class="section-head">
          <h2 class="section-title">
            ${icon('alert', 14)} ${esc(tr('needsYouTitle'))}
            <span class="pill pill-warn num ${consumeOneShotClass(`needs-cnt:${needsYou.length}`, 'is-badge-pop')}">${fmtNum(needsYou.length)}</span>
          </h2>
        </div>
        <div class="attention-list">
          ${needsYou.map((t) => renderNeedsYouCard(t)).join('')}
        </div>
      </section>
    `
        : ''
    }

    <section class="inbox-section" aria-label="${esc(tr('runningTitle'))}">
      <div class="section-head">
        <h2 class="section-title">
          ${icon('bot', 14)} ${esc(tr('runningTitle'))}
          <span class="pill num">${fmtNum(runningHealthy.length)}</span>
        </h2>
        ${
          showPollToggle
            ? `
          <button type="button" class="btn btn-sm ${state.autoPoll ? 'btn-ok' : 'btn-ghost'}" data-action="toggle-poll">
            ${icon('repeat', 13)} ${esc(state.autoPoll ? tr('autoPollOn') : tr('autoPollOff'))}
          </button>
        `
            : ''
        }
      </div>
      <div class="live-list">
        ${
          runningHealthy.length === 0
            ? `<div class="empty" style="padding:14px;">${esc(tr('emptyRunning'))}</div>`
            : runningHealthy.map((t) => renderHealthyLiveRow(t)).join('')
        }
      </div>
    </section>
  `;
}

/* ==================== Bot Squad View (Selectable Squad + Custom Bots + Memory) ==================== */
function renderCrewView(d) {
  const activeBots = getActiveTasks();
  const catalog = d.botCatalog || [];
  const activeSquadSet = new Set(Array.isArray(d.activeSquad) ? d.activeSquad : catalog.map((b) => b.id));
  const isPausedAll = Boolean(d.contextBus?.mainGoal?.bossPaused);

  return `
    <section class="panel" style="padding:14px;">
      <div class="panel-head" style="margin-bottom:4px;">
        <div style="min-width:0;flex:1;">
          <h2 class="panel-title">${icon('users', 15)} ${esc(tr('squadTitle'))} <span class="pill pill-accent num">${esc(tr('squadCountPill', { active: activeSquadSet.size, total: catalog.length }))}</span></h2>
          <p class="muted" style="margin:3px 0 0;font-size:12.5px;">${esc(tr('squadSubtitle'))}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-create-bot">
          ${icon('plus', 14)} ${esc(tr('createCustomBotBtn'))}
        </button>
      </div>
    </section>

    <div class="squad-grid" role="list" aria-label="${esc(tr('squadTitle'))}">
      ${catalog
        .map((b) => {
          const inSquad = activeSquadSet.has(b.id);
          const runningTask = activeBots.find((t) => resolveTaskBotId(t) === b.id) || null;
          const animState = runningTask ? resolveBotAnimState(runningTask, isPausedAll) : isPausedAll ? 'frozen' : 'idle';
          const lessonCount = Number(b.lessonCount || d.lessonsSummary?.[b.id]?.count || 0);
          const confirmDel = state.confirmDeleteBotId === b.id;
          return `
            <article class="squad-card ${inSquad ? '' : 'is-out'}" role="listitem">
              <div class="squad-card-head">
                <div class="squad-card-identity">
                  ${botAvatar(b, animState, 42)}
                  <div style="min-width:0;flex:1;">
                    <div class="squad-card-name">${esc(getBotDisplayName(b))}</div>
                    <div class="row-wrap" style="gap:4px;margin-top:3px;">
                      <span class="pill">${esc(tierLabelOf(b.modelRoute || b.tier, b.tierLabel))}</span>
                      <span class="pill ${b.readOnly ? 'pill-warn' : 'pill-ok'}">${esc(b.readOnly ? tr('auditorBadge') : tr('writerBadge'))}</span>
                      ${b.isCustom ? `<span class="pill pill-accent">${esc(tr('customBadge'))}</span>` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  class="squad-switch"
                  role="switch"
                  aria-checked="${inSquad ? 'true' : 'false'}"
                  aria-label="${esc(tr('squadToggleAria', { name: getBotDisplayName(b) }))}"
                  data-toggle-squad="${esc(b.id)}"
                ></button>
              </div>
              <div class="squad-card-spec">${esc(b.isCustom ? b.specialty || b.summary : isTradZhLocale() ? b.summary : '')}</div>
              <div class="squad-card-foot">
                <div class="row-wrap" style="gap:6px;">
                  <button type="button" class="btn btn-sm" data-open-memory="${esc(b.id)}">
                    ${icon('brain', 13)} ${esc(tr('memoryBtn', { n: fmtNum(lessonCount) }))}
                  </button>
                  <button type="button" class="btn btn-sm btn-ghost" data-quick-dispatch-bot="${esc(b.id)}">
                    ${icon('play', 13)} ${esc(tr('dispatchThisBot'))}
                  </button>
                </div>
                ${
                  b.isCustom
                    ? `<div class="row-wrap" style="gap:4px;">
                        <button type="button" class="btn btn-sm btn-ghost" data-edit-bot="${esc(b.id)}" aria-label="${esc(tr('editBotBtn'))}">${icon('edit', 13)}</button>
                        ${
                          confirmDel
                            ? `<button type="button" class="btn btn-sm btn-danger" data-confirm-delete-bot="${esc(b.id)}">${esc(tr('confirmDeleteBotBtn'))}</button>
                               <button type="button" class="btn btn-sm btn-ghost" data-action="cancel-delete-bot">${icon('x', 13)}</button>`
                            : `<button type="button" class="btn btn-sm btn-ghost" data-arm-delete-bot="${esc(b.id)}" aria-label="${esc(tr('deleteBotBtn'))}">${icon('trash', 13)}</button>`
                        }
                      </div>`
                    : ''
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>

    ${renderFocusInboxSections(activeBots, { showPollToggle: true })}
  `;
}

/* ==================== View 1: 60s Simple Mode (Plan / Build / Ship) & Pro 9-Bot Room ==================== */
function renderBossView(d) {
  const bus = d.contextBus || {};
  const goal = bus.mainGoal || {};
  const activeBots = getActiveTasks();
  const handoffs = bus.handoffs || [];
  const catalog = d.botCatalog || [];
  const isPausedAll = Boolean(goal.bossPaused);
  const manualInfo = state.manualRole ? getRoleInfo(state.manualRole) : null;
  const hasAdvancedOverride = Boolean(state.manualRole || state.composerOwned.trim() || state.composerChecklistText.trim());
  const readyLanes = (d.lanes?.lanes || []).filter((l) => !l.prunable);

  return `
    <section class="simple-hero" aria-label="${esc(tr('simpleBadge'))}">
      <div class="simple-hero-head">
        <div style="min-width:0;flex:1;">
          <span class="pill pill-accent">${icon('sparkles', 11)} ${esc(tr('simpleBadge'))}</span>
          <h2 class="simple-hero-title">${esc(tr('simpleTitle'))}</h2>
          <p class="simple-hero-sub">${esc(tr('simpleSubtitle'))}</p>
        </div>
        <button
          type="button"
          class="btn btn-sm pro-toggle-btn ${state.proMode ? 'btn-ok' : ''}"
          data-action="toggle-pro-mode"
          aria-expanded="${state.proMode ? 'true' : 'false'}"
        >
          ${icon('sliders', 13)}
          <span>${esc(state.proMode ? tr('proToggleOn') : tr('proToggleOff'))}</span>
        </button>
      </div>

      <div class="composer-box">
        <div class="voice-cmd-bar">
          <span class="voice-mic-icon" title="${esc(tr('voiceHint'))}">${icon('mic', 16)}</span>
          <input
            type="text"
            class="voice-cmd-input"
            id="boss-mission-input"
            value="${esc(state.missionInput)}"
            placeholder="${esc(tr('voiceBarPlaceholder'))}"
            aria-label="${esc(tr('composerAria'))}"
          />
          <button
            type="button"
            class="btn btn-primary btn-sm"
            id="boss-quick-go-btn"
            ${state.busyAction || isPausedAll ? 'disabled' : ''}
          >
            ${icon('send', 13)} ${esc(state.busyAction ? tr('dispatchingBtn') : tr('dispatchBtn'))}
          </button>
        </div>

        <div class="simple-actions">
          <button
            type="button"
            class="simple-step-card"
            data-simple-step="plan"
            ${state.busyAction || isPausedAll ? 'disabled' : ''}
          >
            <span class="simple-step-title">${icon('compass', 15)} ${esc(tr('stepPlanTitle'))}</span>
            <span class="simple-step-desc">${esc(tr('stepPlanDesc'))}</span>
          </button>
          <button
            type="button"
            class="simple-step-card is-primary"
            data-simple-step="build"
            ${state.busyAction || isPausedAll ? 'disabled' : ''}
          >
            <span class="simple-step-title">${icon('code', 15)} ${esc(tr('stepBuildTitle'))}</span>
            <span class="simple-step-desc">${esc(tr('stepBuildDesc'))}</span>
          </button>
          <button
            type="button"
            class="simple-step-card"
            data-simple-step="ship"
            ${readyLanes.length === 0 ? 'disabled' : ''}
          >
            <span class="simple-step-title">${icon('git-pr', 15)} ${esc(tr('stepShipTitle'))}</span>
            <span class="simple-step-desc">${esc(tr('stepShipDesc'))}</span>
          </button>
        </div>

        ${
          state.proMode
            ? `
        <div class="composer-bar" style="padding-top:4px;border-top:1px solid var(--hairline);">
          <div class="mode-strip" role="radiogroup" aria-label="${esc(tr('dispatchModesAria'))}">
            ${BOSS_MODES.map((m) => {
              const selected = !state.manualRole && state.selectedMode === m.id;
              return `
                <button
                  type="button"
                  class="recipe-chip ${selected ? 'selected' : ''}"
                  data-boss-mode="${esc(m.id)}"
                  role="radio"
                  aria-checked="${selected ? 'true' : 'false'}"
                >
                  ${icon(m.icon, 13)}
                  <span>${esc(tr(m.key))}</span>
                </button>
              `;
            }).join('')}
            <button
              type="button"
              class="btn btn-sm ${state.showAdvancedComposer || hasAdvancedOverride ? 'btn-ok' : 'btn-ghost'}"
              data-action="toggle-advanced-composer"
              aria-expanded="${state.showAdvancedComposer ? 'true' : 'false'}"
            >
              ${icon('sliders', 13)}
              <span>${esc(manualInfo ? tr('manualPicked', { name: roleShortOf(manualInfo.id, manualInfo.shortName) }) : tr('advancedPicker'))}</span>
            </button>
          </div>

          <button
            type="button"
            class="btn btn-primary btn-lg"
            id="boss-dispatch-btn"
            ${state.busyAction || isPausedAll ? 'disabled' : ''}
          >
            ${icon('play', 14)} ${esc(state.busyAction ? tr('dispatchingBtn') : tr('dispatchBtn'))}
          </button>
        </div>

        ${
          state.showAdvancedComposer
            ? `
          <div class="advanced-drawer">
            <div class="row-wrap" style="justify-content:space-between;">
              <span class="muted" style="font-size:12px;font-weight:600;">${esc(tr('manualRoleHeading'))}</span>
              ${
                state.manualRole
                  ? `<button type="button" class="btn btn-sm btn-ghost" data-action="clear-manual-role">${esc(tr('clearManualRole'))}</button>`
                  : `<span class="subtle" style="font-size:11.5px;">${esc(tr('manualRoleHint'))}</span>`
              }
            </div>

            <div class="role-grid">
              ${catalog
                .map(
                  (b) => `
                  <button type="button" class="role-tile ${state.manualRole === b.id ? 'selected' : ''}" data-pick-role="${esc(b.id)}">
                    <div class="role-tile-head">
                      <span class="row-wrap" style="gap:6px;">${botAvatar(b, 'idle', 20)} ${esc(getBotDisplayName(b))}</span>
                      <span class="pill">${esc(tierLabelOf(b.modelRoute || b.tier, b.tierLabel))}</span>
                    </div>
                    <div class="role-tile-desc">${esc(b.isCustom ? b.specialty || b.summary : isTradZhLocale() ? b.summary : b.enName || b.id)}</div>
                  </button>
                `
                )
                .join('')}
            </div>

            <div class="form-grid">
              <div class="field">
                <label for="composer-owned-input">${esc(tr('ownedFilesLabel'))}</label>
                <input class="input mono" id="composer-owned-input" value="${esc(state.composerOwned)}" placeholder="${esc(tr('ownedFilesPlaceholder'))}" />
              </div>
              <div class="field">
                <label for="composer-checklist-input">${esc(tr('customChecklistLabel'))}</label>
                <textarea class="textarea" id="composer-checklist-input" style="min-height:60px;" placeholder="${esc(tr('customChecklistPlaceholder'))}">${esc(state.composerChecklistText)}</textarea>
              </div>
            </div>
          </div>
        `
            : ''
        }
        `
            : ''
        }
      </div>
    </section>

    ${renderFocusInboxSections(activeBots, { showPollToggle: true, onboarding: true })}

    ${
      state.proMode && handoffs.length > 0
        ? `
      <details class="handoff-disclosure">
        <summary>
          <span class="row-wrap" style="gap:6px;">${icon('zap', 14)} ${esc(tr('handoffDisclosure', { n: fmtNum(handoffs.length) }))}</span>
          ${icon('chevron-down', 14, 'chevron-rot')}
        </summary>
        <div class="handoff-list">
          ${handoffs
            .slice(0, 6)
            .map((h) => {
              const fromInfo = getRoleInfo(h.fromRole);
              const toInfo = getRoleInfo(h.toRole);
              return `
                <div class="handoff-row">
                  <div class="row-wrap" style="justify-content:space-between;">
                    <div class="row-wrap">
                      <span class="pill">${icon(fromInfo.icon, 12)} ${esc(roleShortOf(h.fromRole, fromInfo.shortName))}</span>
                      ${renderRelayConnector()}
                      <span class="pill pill-accent">${icon(toInfo.icon, 12)} ${esc(roleShortOf(h.toRole, toInfo.shortName))}</span>
                      <span class="pill num">~${fmtNum(h.estTokens)} tok</span>
                    </div>
                    <span class="subtle mono">${esc(fmtShortTime(h.createdAt))}</span>
                  </div>
                  <div style="font-size:13px;">${esc(h.summary)}</div>
                  ${h.nextAction ? `<div class="muted" style="font-size:12px;">${esc(tr('nextPrefix', { text: h.nextAction }))}</div>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
      </details>
    `
        : ''
    }
  `;
}

/* ==================== View 2: Contextual Single-CTA Bot Workspace ==================== */
function renderBotWorkspaceView(d) {
  const task = getSelectedTask();
  if (!task) return renderBossView(d);

  const role = getRoleInfo(resolveTaskBotId(task));
  const rShort = getBotShortName(role);
  const st = STATUS_META[task.status] || { cls: 'pill' };
  const ctrl = CONTROL_META[task.controlState] || CONTROL_META.active;
  const checklist = task.checklist || [];
  const doneCount = checklist.filter((c) => c.done).length;
  const pendingCount = checklist.length - doneCount;
  const stepIdx = computeWorkflowStepIndex(task);
  const isSpin = task.controlState === 'paused' && task.pauseReason === 'empty_movement_detected';
  const isLoopCap = task.controlState === 'paused' && task.pauseReason === 'autopilot_loop_limit';
  const isBreaker = task.retryCount >= task.maxRetries;
  const isPausedState = isSpin || isLoopCap || isBreaker || task.controlState === 'paused' || task.controlState === 'recalled';
  const isVerifiedState = !isPausedState && ['verified', 'blind_reviewed'].includes(task.status);
  const nextRoles = role.defaultHandoffs || ['redteam', 'boss'];
  const confirmAbort = state.confirmAbortTaskId === task.id;
  const activeBots = getActiveTasks();
  const wfFallback = [tr('stepPlanTitle'), tr('stepBuildTitle'), 'Verify', tr('stepShipTitle')];

  let primaryCtaHtml = '';
  if (isPausedState) {
    primaryCtaHtml = `
      <button type="button" class="btn btn-warn" data-action="toggle-unblock-form" ${state.busyAction ? 'disabled' : ''}>
        ${icon('unlock', 14)} ${esc(tr('unblockBtn'))}
      </button>
    `;
  } else if (isVerifiedState) {
    primaryCtaHtml = task.worktreePath
      ? `<button type="button" class="btn btn-primary" data-inspect-lane="${esc(task.worktreePath)}">${icon('git-pr', 14)} ${esc(tr('goShipBtn'))}</button>`
      : `<button type="button" class="btn btn-primary" data-action="toggle-handoff-form">${icon('send', 14)} ${esc(tr('goShipBtn'))}</button>`;
  } else {
    primaryCtaHtml = `
      <button type="button" class="btn" data-bot-action="pause" data-task-id="${esc(task.id)}" ${state.busyAction ? 'disabled' : ''}>
        ${icon('pause', 14)} ${esc(tr('pauseBtn'))}
      </button>
    `;
  }

  return `
    <div class="row-wrap" style="justify-content:space-between;">
      <button type="button" class="btn btn-sm btn-ghost" data-nav="boss">${icon('arrow-left', 14)} ${esc(tr('backToBoss'))}</button>
      <div class="row-wrap">
        <span class="pill">${icon(role.icon, 12)} ${esc(rShort)}</span>
        <span class="pill">${esc(tierLabelOf(task.botModel, task.botModel))}</span>
        <span class="${st.cls}">${esc(statusLabel(task.status))}</span>
        ${task.controlState !== 'active' ? `<span class="${ctrl.cls}">${esc(ctrlLabel(task.controlState))}</span>` : ''}
      </div>
    </div>

    ${
      activeBots.length > 1
        ? `
      <div class="bot-switcher-strip" aria-label="${esc(tr('botTeam'))}">
        ${activeBots
          .map((bt) => {
            const btBotId = resolveTaskBotId(bt);
            const bRole = getRoleInfo(btBotId);
            const dupRole = activeBots.filter((x) => resolveTaskBotId(x) === btBotId).length > 1;
            const suffix = dupRole ? `·${bt.id.slice(-3)}` : '';
            return `
              <button type="button" class="bot-switcher-chip ${bt.id === task.id ? 'active' : ''}" data-open-bot="${esc(bt.id)}">
                ${botAvatar(bRole, resolveBotAnimState(bt, Boolean(d.contextBus?.mainGoal?.bossPaused)), 18)}
                <span>${esc(getBotShortName(bRole))}${esc(suffix)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `
        : ''
    }

    <div class="panel ${state.justDispatchedTaskId === task.id ? consumeOneShotClass(`spring-ws:${task.id}`, 'is-spring-enter') : ''}">
      <div class="bot-cta-bar" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          ${botAvatar(getRoleInfo(resolveTaskBotId(task)), resolveBotAnimState(task, Boolean(d.contextBus?.mainGoal?.bossPaused)), 40)}
          <div style="min-width:0;flex:1;">
            <h2 class="panel-title" style="font-size:15.5px;">${esc(task.title)}</h2>
            <div class="muted row-wrap" style="font-size:12px;margin-top:3px;gap:5px;">
              <span class="mono">${esc(task.id)}</span>
              ${task.branch ? `<span>·</span><span class="mono">${esc(task.branch)}</span>` : ''}
              ${
                task.autoRelay?.lastRelayedRole
                  ? `<span>·</span><span class="pill" style="padding:1px 6px;">${esc(getBotShortName(resolveTaskBotId(task)))}</span>${renderRelayConnector()}<span class="pill pill-accent" style="padding:1px 6px;">${esc(roleShortOf(task.autoRelay.lastRelayedRole))}</span>`
                  : task.autoRelay?.bouncedFromRole
                    ? `<span>·</span><span class="pill pill-warn" style="padding:1px 6px;">${esc(roleShortOf(task.autoRelay.bouncedFromRole))}</span>${renderRelayConnector()}<span class="pill" style="padding:1px 6px;">${esc(getBotShortName(resolveTaskBotId(task)))}</span>`
                    : ''
              }
            </div>
          </div>
        </div>

        <div class="bot-cta-group">
          <button type="button" class="btn btn-sm btn-ghost" data-open-memory="${esc(resolveTaskBotId(task))}" title="${esc(tr('memoryBtn', { n: Number(getRoleInfo(resolveTaskBotId(task)).lessonCount || 0) }))}">
            ${icon('brain', 14)} ${esc(tr('memoryBtn', { n: fmtNum(Number(getRoleInfo(resolveTaskBotId(task)).lessonCount || 0)) }))}
          </button>
          ${primaryCtaHtml}

          <div class="overflow-wrap">
            <button
              type="button"
              class="btn btn-icon"
              id="bot-overflow-btn"
              data-action="toggle-bot-overflow"
              aria-label="${esc(tr('moreActionsAria'))}"
              aria-haspopup="menu"
              aria-expanded="${state.showBotOverflowMenu ? 'true' : 'false'}"
            >
              ${icon('more-horizontal', 16)}
            </button>

            ${
              state.showBotOverflowMenu
                ? `
              <div class="overflow-menu" role="menu" aria-label="${esc(tr('moreActionsAria'))}">
                ${
                  isPausedState && !isSpin && !isLoopCap && !isBreaker
                    ? `<button type="button" class="menu-item" role="menuitem" data-bot-action="resume" data-task-id="${esc(task.id)}">${icon('play', 14)} ${esc(tr('resumeDirectMenu'))}</button>`
                    : ''
                }
                <button type="button" class="menu-item" role="menuitem" data-action="toggle-redirect-form">${icon('target', 14)} ${esc(tr('redirectMenu'))}</button>
                <button type="button" class="menu-item" role="menuitem" data-action="toggle-handoff-form">${icon('send', 14)} ${esc(tr('handoffMenu'))}</button>
                <button type="button" class="menu-item" role="menuitem" data-action="copy-bot-prompt" data-task-id="${esc(task.id)}">${icon('copy', 14)} ${esc(tr('copyPromptMenu'))}</button>
                <button type="button" class="menu-item" role="menuitem" data-bot-action="recall" data-task-id="${esc(task.id)}">${icon('arrow-left', 14)} ${esc(tr('recallMenu'))}</button>
                <div class="menu-divider"></div>
                ${
                  confirmAbort
                    ? `
                      <button type="button" class="menu-item menu-item-danger" role="menuitem" data-bot-action="abort" data-task-id="${esc(task.id)}">${icon('trash', 14)} ${esc(tr('confirmAbortMenu'))}</button>
                      <button type="button" class="menu-item" role="menuitem" data-action="cancel-abort">${icon('x', 14)} ${esc(tr('cancelAbortMenu'))}</button>
                    `
                    : `<button type="button" class="menu-item menu-item-danger" role="menuitem" data-action="arm-abort" data-task-id="${esc(task.id)}">${icon('stop', 14)} ${esc(tr('abortMenu'))}</button>`
                }
              </div>
            `
                : ''
            }
          </div>
        </div>
      </div>

      <div class="stepper" style="margin-bottom:12px;">
        ${(isTradZhLocale() && role.workflow?.length ? role.workflow : wfFallback)
          .slice(0, 4)
          .map((label, idx) => {
            const cls = idx < stepIdx ? 'done' : idx === stepIdx ? 'current' : '';
            return `
              <div class="step-item ${cls}">
                <span class="step-idx num">${esc(tr('stepLabel', { n: idx + 1 }))}</span>
                <span class="step-name">${esc(label)}</span>
              </div>
            `;
          })
          .join('')}
      </div>

      ${
        isSpin || isLoopCap || isBreaker
          ? `
        <div class="banner banner-err" style="margin-bottom:10px;">
          <span>${icon('alert', 14)} ${esc(
            isLoopCap
              ? tr('bannerLoopCap', { count: task.autoRelay?.loopCount || 0, max: task.autoRelay?.maxAutoLoops || 2 })
              : isSpin
                ? tr('bannerSpin', { count: task.idleGuard.noProgressStreak, max: task.idleGuard.maxNoProgress })
                : tr('bannerBreaker', { count: task.retryCount, max: task.maxRetries })
          )}</span>
        </div>
      `
          : ''
      }

      ${
        task.bossHint
          ? `<div class="banner banner-ok" style="margin-bottom:10px;"><span>${icon('crown', 14)} ${esc(tr('bossHintPrefix', { text: task.bossHint }))}</span></div>`
          : ''
      }

      ${
        state.showUnblockForm
          ? `
        <form id="unblock-form" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--hairline);">
          <div class="field">
            <label for="unblock-hint-input">${esc(tr('unblockHintLabel'))} ${esc(isSpin || isLoopCap || isBreaker ? tr('unblockHintReq') : tr('unblockHintOpt'))}</label>
            <input
              class="input"
              id="unblock-hint-input"
              ${isSpin || isLoopCap || isBreaker ? 'required' : ''}
              placeholder="${esc(tr('unblockHintPlaceholder'))}"
            />
          </div>
          <label class="remember-rule-row">
            <input type="checkbox" id="unblock-remember-cb" ${state.unblockRememberRule ? 'checked' : ''} />
            <span>${esc(tr('rememberRuleLabel', { name: getBotShortName(resolveTaskBotId(task)) }))}</span>
          </label>
          <div class="row-wrap" style="margin-top:9px;">
            <button type="submit" class="btn btn-warn">${icon('unlock', 14)} ${esc(tr('unblockSubmit'))}</button>
            <button type="button" class="btn btn-ghost" data-action="toggle-unblock-form">${esc(tr('cancelBtn'))}</button>
          </div>
        </form>
      `
          : ''
      }

      ${
        state.showRedirectForm
          ? `
        <form id="redirect-form" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--hairline);">
          <div class="form-grid">
            <div class="field">
              <label for="redirect-title-input">${esc(tr('redirectTitleLabel'))}</label>
              <input class="input" id="redirect-title-input" value="${esc(task.title)}" />
            </div>
            <div class="field">
              <label for="redirect-owned-input">${esc(tr('redirectOwnedLabel'))}</label>
              <input class="input mono" id="redirect-owned-input" value="${esc((task.ownedFiles || []).join(', '))}" />
            </div>
            <div class="field" style="grid-column:1 / -1;">
              <label for="redirect-hint-input">${esc(tr('redirectHintLabel'))}</label>
              <input class="input" id="redirect-hint-input" value="${esc(task.bossHint || '')}" placeholder="${esc(tr('redirectHintPlaceholder'))}" />
            </div>
          </div>
          <div class="row-wrap" style="margin-top:9px;">
            <button type="submit" class="btn btn-primary">${icon('check', 14)} ${esc(tr('applyBtn'))}</button>
            <button type="button" class="btn btn-ghost" data-action="toggle-redirect-form">${esc(tr('cancelBtn'))}</button>
          </div>
        </form>
      `
          : ''
      }

      ${
        state.showHandoffForm
          ? `
        <form id="handoff-form" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--hairline);">
          <div class="form-grid">
            <div class="field">
              <label for="handoff-role-select">${esc(tr('handoffTargetLabel'))}</label>
              <select class="select" id="handoff-role-select">
                ${(d.botCatalog || [])
                  .filter((b) => b.id !== resolveTaskBotId(task))
                  .map(
                    (b) => `<option value="${esc(b.id)}" ${b.id === nextRoles[0] ? 'selected' : ''}>${esc(getBotDisplayName(b))} (${esc(tierLabelOf(b.modelRoute || b.tier, b.tierLabel))})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="field">
              <label for="handoff-next-input">${esc(tr('handoffNextLabel'))}</label>
              <input class="input" id="handoff-next-input" required value="${esc(tr('defaultHandoffNext', { title: task.title }))}" />
            </div>
            <div class="field" style="grid-column:1 / -1;">
              <label for="handoff-summary-input">${esc(tr('handoffSummaryLabel'))}</label>
              <textarea class="textarea" id="handoff-summary-input" required>${esc(
                task.lastVerify?.ok
                  ? tr('defaultHandoffSummaryOk', { title: task.title, cmd: task.lastVerify.cmd })
                  : tr('defaultHandoffSummaryWip', { title: task.title })
              )}</textarea>
            </div>
          </div>
          <div class="row-wrap" style="margin-top:9px;">
            <button type="submit" class="btn btn-primary">${icon('send', 14)} ${esc(tr('handoffSubmit'))}</button>
            <button type="button" class="btn btn-ghost" data-action="toggle-handoff-form">${esc(tr('cancelBtn'))}</button>
          </div>
        </form>
      `
          : ''
      }
    </div>

    <div class="two-col">
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">${icon('lock', 15)} ${esc(tr('checklistTitle', { done: doneCount, total: checklist.length }))}</h3>
          <span class="${pendingCount > 0 ? 'pill pill-warn' : 'pill pill-ok'}">
            ${esc(pendingCount > 0 ? tr('checklistRemaining', { n: pendingCount }) : tr('checklistAllDone'))}
          </span>
        </div>

        <ul class="checklist">
          ${
            checklist.length === 0
              ? `<li class="empty">${esc(tr('checklistEmpty'))}</li>`
              : checklist
                  .map(
                    (item) => `
                  <li class="check-item ${item.done ? 'done' : ''}">
                    <button
                      type="button"
                      class="check-toggle ${item.done ? 'checked' : ''}"
                      data-check-toggle="${esc(item.id)}"
                      aria-label="${esc(item.text)}"
                      aria-pressed="${item.done ? 'true' : 'false'}"
                    >
                      <span class="check-box">${item.done ? icon('check', 13) : ''}</span>
                    </button>
                    <div class="check-body">
                      <div class="check-text">${esc(item.text)}</div>
                      ${item.evidence ? `<div class="subtle" style="font-size:11.5px;">${esc(tr('evidencePrefix', { text: item.evidence }))}</div>` : ''}
                    </div>
                    <button type="button" class="btn btn-sm btn-ghost" data-check-remove="${esc(item.id)}" aria-label="${esc(tr('removeBtn'))}">
                      ${icon('x', 13)}
                    </button>
                  </li>
                `
                  )
                  .join('')
          }
        </ul>

        <div class="row-wrap" style="margin-top:10px;">
          <input class="input" id="new-checklist-input" style="flex:1;min-width:140px;" placeholder="${esc(tr('addChecklistPlaceholder'))}" value="${esc(state.newChecklistText)}" />
          <button type="button" class="btn" id="add-checklist-btn">${icon('plus', 14)} ${esc(tr('addBtn'))}</button>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">${icon('terminal', 15)} ${esc(tr('laneVerifyTitle'))}</h3>
          <span class="pill num">${esc(tr('stepsCounter', { cur: task.idleGuard?.stepCount || 0, max: task.idleGuard?.maxSteps || 12 }))}</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
          <div class="muted" style="overflow-wrap:anywhere;">
            ${esc(tr('locationPrefix'))} <span class="mono">${esc(task.worktreePath || d.workspace)}</span>
          </div>
          ${
            task.ownedFiles?.length
              ? `<div class="row-wrap"><span class="muted">${esc(tr('whitelistPrefix'))}</span>${task.ownedFiles.map((f) => `<span class="pill mono">${esc(f)}</span>`).join('')}</div>`
              : `<div class="subtle">${esc(tr('noWhitelistHint'))}</div>`
          }

          <div class="row-wrap" style="padding:7px 10px;border-radius:8px;background:var(--surface-2);border:1px solid var(--hairline);justify-content:space-between;">
            <span class="muted">${esc(tr('antiSpinStreak'))}</span>
            <strong class="num ${(task.idleGuard?.noProgressStreak || 0) > 0 ? 'pill pill-warn' : 'pill pill-ok'}">
              ${task.idleGuard?.noProgressStreak || 0} / ${task.idleGuard?.maxNoProgress || 2}
            </strong>
          </div>

          <div class="row-wrap">
            ${
              task.worktreePath
                ? `
                <button type="button" class="btn btn-primary" data-run-verify-lane="${esc(task.worktreePath)}" data-task-id="${esc(task.id)}" ${state.verifyRunning || task.controlState !== 'active' ? 'disabled' : ''}>
                  ${icon('play', 14)} ${esc(state.verifyRunning ? tr('runningVerifyBtn') : tr('runVerifyBtn'))}
                </button>
                <button type="button" class="btn" data-inspect-lane="${esc(task.worktreePath)}">${icon('git-pr', 14)} ${esc(tr('viewReviewBtn'))}</button>
              `
                : `<span class="subtle">${esc(tr('nonLaneRoleHint'))}</span>`
            }
          </div>

          ${
            task.lastVerify
              ? `
            <div class="banner ${task.lastVerify.ok ? 'banner-ok' : 'banner-err'}" style="margin-top:2px;">
              <span>${icon(task.lastVerify.ok ? 'check' : 'alert', 14)} ${esc(task.lastVerify.cmd)} · exit ${fmtNum(task.lastVerify.exitCode)} (${fmtNum(task.lastVerify.durationMs)}ms)</span>
            </div>
            <pre class="code-pre" style="max-height:170px;">${esc(task.lastVerify.outputTail || '')}</pre>
          `
              : `<div class="empty" style="padding:12px 8px;">${esc(tr('noVerifyYet'))}</div>`
          }
        </div>
      </div>
    </div>
  `;
}

/* ==================== View 3: 3-Second Visual Ship Card ==================== */
function renderReviewView(d) {
  const lanes = (d.lanes?.lanes || []).filter((l) => !l.prunable);
  const rev = state.review;

  if (!d.lanes?.isRepo || lanes.length === 0) {
    return `<div class="panel empty">${esc(tr('reviewNoRepo'))}</div>`;
  }

  const secretOk = rev ? rev.sensitiveHits.length === 0 : false;
  const ownOk = rev ? rev.ownershipViolations.length === 0 : false;
  const checkOk = rev ? (rev.pendingChecklistCount || 0) === 0 : false;
  const verifyOk = rev ? Boolean(rev.verifyFreshForHead) : false;
  const reviewOk = rev ? rev.linkedTask?.lastReview?.verdict === 'approved' : false;
  const allHardPass = Boolean(rev && secretOk && ownOk && checkOk && verifyOk && rev.prReadiness?.ready);
  const gatesExpanded = Boolean(rev && (!allHardPass || state.reviewGatesExpanded));

  const safeProofs = (rev?.visualProofs || []).filter((p) => isSafeProofDataUrl(p.dataUrl));
  const summaryBullets =
    rev?.changeSummary?.length > 0 && isTradZhLocale()
      ? rev.changeSummary
      : rev
        ? [
            tr('reviewBulletFiles', { branch: rev.branch, base: rev.baseBranch, n: rev.allTouchedFiles.length }),
            rev.verifyFreshForHead
              ? tr('reviewBulletVerifyOk', { cmd: rev.effectiveVerify?.cmd || 'verify' })
              : tr('reviewBulletVerifyWait'),
          ]
        : [];

  return `
    <div class="review-toolbar">
      <div class="review-toolbar-group grow">
        <select class="select mono" id="review-lane-select" aria-label="${esc(tr('reviewSelectAria'))}">
          ${lanes
            .map(
              (l) => `<option value="${esc(l.path)}" ${l.path === state.selectedLanePath ? 'selected' : ''}>${esc(l.branch || l.name)}${l.isMain ? esc(tr('mainBranchSuffix')) : ''}</option>`
            )
            .join('')}
        </select>
        <button type="button" class="btn btn-icon" id="review-reload-btn" title="${esc(tr('reloadReviewTitle'))}" aria-label="${esc(tr('reloadReviewTitle'))}" ${state.reviewLoading ? 'disabled' : ''}>
          ${icon('refresh', 14)}
        </button>
      </div>

      ${
        rev
          ? `
        <div class="review-toolbar-group">
          <select class="select" id="verify-preset-select" aria-label="${esc(tr('autoVerifyOpt'))}">
            <option value="auto" ${state.verifyPreset === 'auto' ? 'selected' : ''}>${esc(tr('autoVerifyOpt'))}</option>
            ${(rev.verifyCandidates || [])
              .map((c) => `<option value="${esc(c.id)}" ${state.verifyPreset === c.id ? 'selected' : ''}>${esc(c.label)}</option>`)
              .join('')}
          </select>
          <button type="button" class="btn btn-ok" id="run-verify-btn" ${state.verifyRunning ? 'disabled' : ''}>
            ${icon('play', 13)} ${esc(state.verifyRunning ? tr('runningVerifyBtn') : tr('runVerifyShort'))}
          </button>
          <button type="button" class="btn btn-icon btn-ghost" id="attach-review-btn" title="${esc(tr('attachReviewTitle'))}" aria-label="${esc(tr('attachReviewTitle'))}">
            ${icon('radar', 15)}
          </button>
        </div>
      `
          : ''
      }
    </div>

    ${
      state.reviewLoading
        ? `<div class="panel empty">${esc(tr('loadingReview'))}</div>`
        : !rev
          ? `<div class="panel empty">${esc(tr('selectLaneHint'))}</div>`
          : `
        <div class="gate-strip ${allHardPass ? 'ok' : !secretOk || !ownOk ? 'err' : 'warn'}">
          <div class="gate-strip-row">
            ${(() => {
              const gatePopKey = `gates:${rev.branch}:${rev.headFull || rev.head}:${verifyOk ? 'pass' : 'wait'}:${reviewOk ? 'rt' : 'no'}`;
              const gatePop = verifyOk ? consumeOneShotClass(gatePopKey, 'is-gate-pop') : '';
              return `
            <div class="row-wrap" style="gap:8px;">
              <span class="pill ${allHardPass ? 'pill-ok' : !secretOk || !ownOk ? 'pill-err' : 'pill-warn'}">
                ${icon(allHardPass ? 'check' : 'alert', 12)}
                ${esc(allHardPass ? (reviewOk ? tr('gatesAllGreen5') : tr('gatesAllGreen4')) : tr('gatesPending'))}
              </span>
              <div class="gate-inline-checks">
                <span class="gate-chip ${secretOk ? `ok ${gatePop}` : 'err'}" style="--stagger-idx:0;">${secretOk ? '✓' : '✕'} ${esc(tr('gateSecretShort'))}</span>
                <span class="gate-chip ${ownOk ? `ok ${gatePop}` : 'err'}" style="--stagger-idx:1;">${ownOk ? '✓' : '✕'} ${esc(tr('gateOwnShort'))}</span>
                <span class="gate-chip ${checkOk ? `ok ${gatePop}` : 'warn'}" style="--stagger-idx:2;">${checkOk ? '✓' : '!'} ${esc(tr('gateJobsShort'))}</span>
                <span class="gate-chip ${verifyOk ? `ok ${gatePop}` : 'warn'}" style="--stagger-idx:3;">${verifyOk ? '✓' : '!'} ${esc(tr('gateVerifyShort'))}</span>
                <span class="gate-chip ${reviewOk ? `ok ${gatePop}` : 'warn'}" style="--stagger-idx:4;">${reviewOk ? '✓' : '○'} ${esc(tr('gateRedShort'))}</span>
              </div>
            </div>`;
            })()}

            <div class="row-wrap">
              ${
                rev.linkedTask && rev.linkedTask.status === 'verified'
                  ? `<button type="button" class="btn btn-sm btn-ok" id="mark-reviewed-btn">${icon('check', 13)} ${esc(tr('markRedApprovedBtn'))}</button>`
                  : ''
              }
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                data-action="toggle-review-gates"
                aria-expanded="${gatesExpanded ? 'true' : 'false'}"
              >
                ${esc(gatesExpanded ? tr('collapseGates') : tr('expandGates'))}
              </button>
            </div>
          </div>

          ${
            gatesExpanded
              ? (() => {
                  const tilePop = verifyOk
                    ? consumeOneShotClass(`gate-tiles:${rev.branch}:${rev.headFull || rev.head}:${reviewOk ? 'rt' : 'no'}`, 'is-gate-pop')
                    : '';
                  return `
            <div class="gate-grid">
              <div class="gate-tile ${secretOk ? `ok ${tilePop}` : 'err'}" style="--stagger-idx:0;">
                <div class="gate-label">${esc(tr('gate1Label'))}</div>
                <div class="gate-val">${esc(secretOk ? tr('gate1Ok') : tr('gate1Fail', { n: fmtNum(rev.sensitiveHits.length) }))}</div>
              </div>
              <div class="gate-tile ${ownOk ? `ok ${tilePop}` : 'err'}" style="--stagger-idx:1;">
                <div class="gate-label">${esc(tr('gate2Label'))}</div>
                <div class="gate-val">${esc(ownOk ? tr('gate2Ok') : tr('gate2Fail', { n: fmtNum(rev.ownershipViolations.length) }))}</div>
              </div>
              <div class="gate-tile ${checkOk ? `ok ${tilePop}` : 'warn'}" style="--stagger-idx:2;">
                <div class="gate-label">${esc(tr('gate3Label'))}</div>
                <div class="gate-val">${esc(checkOk ? tr('gate3Ok') : tr('gate3Fail', { n: fmtNum(rev.pendingChecklistCount) }))}</div>
              </div>
              <div class="gate-tile ${verifyOk ? `ok ${tilePop}` : 'warn'}" style="--stagger-idx:3;">
                <div class="gate-label">${esc(tr('gate4Label'))}</div>
                <div class="gate-val">${esc(verifyOk ? tr('gate4Ok') : tr('gate4Fail'))}</div>
              </div>
              <div class="gate-tile ${reviewOk ? `ok ${tilePop}` : 'warn'}" style="--stagger-idx:4;">
                <div class="gate-label">${esc(tr('gate5Label'))}</div>
                <div class="gate-val">${esc(reviewOk ? tr('gate5Ok') : tr('gate5Fail'))}</div>
              </div>
            </div>
            ${
              !rev.prReadiness?.ready && rev.prReadiness?.blockers?.length
                ? `<div class="banner banner-warn"><span>${icon('alert', 14)} ${esc(rev.prReadiness.blockers.join(' · '))}</span></div>`
                : ''
            }
          `;
                })()
              : ''
          }
        </div>

        <section class="ship-card" aria-label="${esc(tr('navReviewFull'))}">
          <div class="panel-head" style="margin-bottom:0;">
            <h2 class="panel-title">
              ${icon('sparkles', 15)}
              ${esc(rev.linkedTask?.title || rev.branch)}
            </h2>
            <span class="pill mono">${esc(rev.branch)} → ${esc(rev.baseBranch)}</span>
          </div>

          <ul class="ship-summary-list">
            ${summaryBullets
              .slice(0, 3)
              .map((line) => `<li><span class="ship-bullet-dot" aria-hidden="true"></span><span>${esc(line)}</span></li>`)
              .join('')}
          </ul>

          ${
            safeProofs.length > 0
              ? `
            <div class="proof-grid" aria-label="${esc(tr('proofSkipNotice'))}">
              ${safeProofs
                .map(
                  (vp, idx) => `
                <button type="button" class="proof-card" data-open-proof-idx="${idx}">
                  <div class="proof-thumb">
                    <img src="${vp.dataUrl}" alt="${esc(vp.label)} (${esc(vp.relPath)})" loading="lazy" />
                  </div>
                  <div class="proof-meta">
                    <div style="min-width:0;">
                      <div class="proof-label">${esc(vp.label)}</div>
                      <div class="proof-path mono">${esc(vp.relPath)}</div>
                    </div>
                    <span class="pill num">${fmtNum(Math.max(1, Math.round((vp.bytes || 0) / 1024)))} KB</span>
                  </div>
                </button>
              `
                )
                .join('')}
            </div>
          `
              : `
            <div class="proof-empty-hint">
              ${icon('image', 15)}
              <span>${esc(tr('proofEmptyHint'))}</span>
            </div>
          `
          }

          ${
            rev.visualProofSkipped?.length > 0
              ? `<div class="subtle" style="font-size:11.5px;">${esc(tr('proofSkipped', { n: fmtNum(rev.visualProofSkipped.length) }))}</div>`
              : ''
          }
        </section>

        ${
          state.showPrForm && rev.prReadiness?.ready
            ? `
          <form class="panel" id="draft-pr-form">
            <div class="panel-head">
              <h3 class="panel-title">${icon('git-pr', 15)} ${esc(tr('draftPrTitle'))}</h3>
              <button type="button" class="btn btn-sm btn-ghost" id="cancel-pr-form-btn">${icon('x', 13)}</button>
            </div>
            <div class="form-grid">
              <div class="field" style="grid-column:1 / -1;">
                <label for="pr-title-input">${esc(tr('prTitleLabel'))}</label>
                <input class="input" id="pr-title-input" required value="${esc(rev.linkedTask ? `feat: ${rev.linkedTask.title}` : `feat: ${rev.branch}`)}" />
              </div>
              <div class="field" style="grid-column:1 / -1;">
                <label for="pr-body-input">${esc(tr('prBodyLabel'))}</label>
                <textarea class="textarea" id="pr-body-input" placeholder="${esc(tr('prBodyPlaceholder'))}"></textarea>
              </div>
            </div>
            <div class="row-wrap" style="margin-top:10px;">
              <button type="submit" class="btn btn-primary" ${state.prSubmitting ? 'disabled' : ''}>
                ${icon('send', 14)} ${esc(state.prSubmitting ? tr('prSubmittingBtn') : tr('prSubmitBtn'))}
              </button>
            </div>
          </form>
        `
            : ''
        }

        <details class="panel diff-disclosure" id="diff-disclosure" ${state.showDiffDetails ? 'open' : ''}>
          <summary class="diff-summary">
            <span class="row-wrap" style="gap:7px;">
              ${icon('code', 15)}
              <span>${esc(tr('diffTitle', { n: fmtNum(rev.allTouchedFiles.length) }))}</span>
            </span>
            <span class="row-wrap" style="gap:8px;">
              <span class="subtle mono">${esc(rev.head || '')}</span>
              ${icon('chevron-down', 15, 'chevron-rot')}
            </span>
          </summary>

          <div class="diff-disclosure-body">
            ${renderDiffHtml(rev.diffPatch)}

            <div class="two-col">
              <div>
                <h3 class="panel-title" style="margin-bottom:8px;font-size:13px;">${icon('file', 14)} ${esc(tr('touchedFilesTitle', { n: fmtNum(rev.allTouchedFiles.length) }))}</h3>
                ${
                  rev.allTouchedFiles.length === 0
                    ? `<div class="empty">${esc(tr('noTouchedFiles'))}</div>`
                    : `<ul class="checklist">
                      ${rev.allTouchedFiles
                        .map((f) => {
                          const isSens = (rev.sensitiveHits || []).includes(f.path);
                          const isViol = (rev.ownershipViolations || []).includes(f.path);
                          return `
                            <li class="check-item" style="justify-content:space-between;align-items:center;">
                              <div class="row-wrap" style="min-width:0;">
                                <span class="pill mono">${esc(f.status)}</span>
                                ${
                                  f.fileUri && !isSens
                                    ? `<button type="button" class="file-btn" data-open-file="${esc(f.fileUri)}">${esc(f.path)}</button>`
                                    : `<span class="mono">${esc(f.path)}</span>`
                                }
                              </div>
                              <div class="row-wrap">
                                ${isSens ? `<span class="pill pill-err">${esc(tr('maskedSecret'))}</span>` : ''}
                                ${isViol ? `<span class="pill pill-warn">${esc(tr('outOfBounds'))}</span>` : ''}
                              </div>
                            </li>
                          `;
                        })
                        .join('')}
                    </ul>`
                }
              </div>

              <div>
                <h3 class="panel-title" style="margin-bottom:8px;font-size:13px;">${icon('terminal', 14)} ${esc(tr('latestVerifyTitle'))}</h3>
                ${
                  rev.effectiveVerify
                    ? `
                  <div class="row-wrap" style="margin-bottom:6px;">
                    <span class="pill ${rev.effectiveVerify.ok ? 'pill-ok' : 'pill-err'}">${rev.effectiveVerify.ok ? 'PASSED' : 'FAILED'}</span>
                    <span class="pill mono">${esc(rev.effectiveVerify.cmd)}</span>
                    <span class="pill num">${fmtNum(rev.effectiveVerify.durationMs)}ms</span>
                  </div>
                  <pre class="code-pre" style="max-height:220px;">${esc(rev.effectiveVerify.outputTail || '')}</pre>
                `
                    : `<div class="empty">${esc(tr('noVerifyOutput'))}</div>`
                }
              </div>
            </div>
          </div>
        </details>
      `
    }
  `;
}

function renderReviewStickyBar() {
  const rev = state.review;
  if (state.view !== 'review' || !rev) return '';
  const canReject = Boolean(
    rev.linkedTask && ['running', 'verified', 'blind_reviewed', 'draft_pr_ready'].includes(rev.linkedTask.status)
  );
  const prReady = Boolean(rev.prReadiness?.ready);

  return `
    <div class="review-sticky-bar" role="region" aria-label="${esc(tr('navReviewFull'))}">
      <div class="review-sticky-info">
        <span class="dot ${prReady ? 'dot-ok' : 'dot-warn'}"></span>
        <span class="mono">${esc(rev.branch)}</span>
        <span>${esc(prReady ? tr('stickyReady') : tr('stickyPending'))}</span>
      </div>
      <div class="review-sticky-actions">
        <button
          type="button"
          class="btn btn-danger"
          id="reject-review-btn"
          ${!canReject || state.busyAction ? 'disabled' : ''}
        >
          ${icon('x', 14)} ${esc(tr('rejectBtn'))}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          id="toggle-pr-form-btn"
          ${!prReady || state.prSubmitting ? 'disabled' : ''}
        >
          ${icon('send', 14)} ${esc(state.showPrForm ? tr('hidePrBtn') : tr('openPrBtn'))}
        </button>
      </div>
    </div>
  `;
}

function renderProofLightbox() {
  const rev = state.review;
  if (state.lightboxProofIdx < 0 || !rev) return '';
  const safeProofs = (rev.visualProofs || []).filter((p) => isSafeProofDataUrl(p.dataUrl));
  const vp = safeProofs[state.lightboxProofIdx];
  if (!vp) return '';

  return `
    <div class="proof-lightbox" id="proof-lightbox" role="dialog" aria-modal="true" aria-label="${esc(vp.label)}">
      <div class="proof-lightbox-inner">
        <div class="proof-lightbox-head">
          <div style="min-width:0;">
            <strong style="font-size:13.5px;">${esc(vp.label)}</strong>
            <span class="subtle mono" style="margin-left:8px;">${esc(vp.relPath)}</span>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" data-action="close-lightbox" aria-label="${esc(tr('closeBtn'))}">
            ${icon('x', 15)} ${esc(tr('closeBtn'))}
          </button>
        </div>
        <div class="proof-lightbox-body">
          <img src="${vp.dataUrl}" alt="${esc(vp.label)}" />
        </div>
      </div>
    </div>
  `;
}

/* ==================== View 4: Advanced Ops View ==================== */
function renderOpsView(d) {
  const lanes = d.lanes?.lanes || [];
  const issues = d.github?.issues || [];

  return `
    <div class="row-wrap" style="justify-content:space-between;">
      <div class="recipe-strip">
        <button type="button" class="recipe-chip ${state.opsSubTab === 'lanes' ? 'selected' : ''}" data-ops-tab="lanes">${icon('git-branch', 13)} ${esc(tr('opsLanesTab', { n: fmtNum(lanes.length) }))}</button>
        <button type="button" class="recipe-chip ${state.opsSubTab === 'issues' ? 'selected' : ''}" data-ops-tab="issues">${icon('folder', 13)} ${esc(tr('opsIssuesTab', { n: fmtNum(issues.length) }))}</button>
        <button type="button" class="recipe-chip ${state.opsSubTab === 'health' ? 'selected' : ''}" data-ops-tab="health">${icon('check-shield', 13)} ${esc(tr('opsHealthTab'))}</button>
        <button type="button" class="recipe-chip ${state.opsSubTab === 'kb' ? 'selected' : ''}" data-ops-tab="kb">${icon('search', 13)} ${esc(tr('opsKbTab'))}</button>
      </div>
      <div class="row-wrap">
        <button type="button" class="btn btn-sm" data-action="toggle-add-repo">${icon('plus', 13)} ${esc(tr('registerRepoBtn'))}</button>
        <button type="button" class="btn btn-sm btn-ghost" data-nav="boss">${icon('arrow-left', 13)} ${esc(tr('navBoss'))}</button>
      </div>
    </div>

    ${
      state.opsSubTab === 'lanes'
        ? `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">${icon('git-branch', 15)} ${esc(tr('lanesHeading'))}</h3>
          <div class="row-wrap">
            <button type="button" class="btn btn-sm" id="prune-orphans-btn">${icon('trash', 13)} ${esc(tr('pruneOrphansBtn', { n: fmtNum(d.lanes?.orphanCount || 0) }))}</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="toggle-new-lane">${icon('plus', 13)} ${esc(tr('newLaneBtn'))}</button>
          </div>
        </div>

        ${
          state.showNewLaneForm
            ? `
          <form id="new-lane-form" style="margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid var(--hairline);">
            <div class="form-grid">
              <div class="field">
                <label for="lane-slug-input">${esc(tr('laneSlugLabel'))}</label>
                <input class="input mono" id="lane-slug-input" required placeholder="fix-auth" />
              </div>
              <div class="field">
                <label for="lane-title-input">${esc(tr('laneTitleLabel'))}</label>
                <input class="input" id="lane-title-input" required placeholder="Fix auth race" />
              </div>
              <div class="field">
                <label for="lane-owned-input">${esc(tr('laneOwnedLabel'))}</label>
                <input class="input mono" id="lane-owned-input" placeholder="src/auth/" />
              </div>
            </div>
            <div class="row-wrap" style="margin-top:10px;">
              <button type="submit" class="btn btn-primary">${icon('plus', 14)} ${esc(tr('createLaneBtn'))}</button>
              <button type="button" class="btn btn-ghost" data-action="toggle-new-lane">${esc(tr('cancelBtn'))}</button>
            </div>
          </form>
        `
            : ''
        }

        <div class="crew-grid">
          ${lanes
            .map((l) => {
              const armed = state.confirmRemoveLanePath === l.path;
              return `
                <div class="bot-card">
                  <div class="bot-card-head">
                    <span class="mono" style="font-weight:600;">${esc(l.branch || l.name)}</span>
                    <div class="row-wrap">
                      ${l.isMain ? `<span class="pill">${esc(tr('mainPill'))}</span>` : `<span class="pill pill-accent">${esc(tr('isolatedPill'))}</span>`}
                      ${l.prunable ? `<span class="pill pill-err">${esc(tr('orphanPill'))}</span>` : ''}
                    </div>
                  </div>
                  <div class="subtle mono" style="font-size:11.5px;overflow-wrap:anywhere;">${esc(l.path)}</div>
                  <div class="row-wrap">
                    <span class="pill num">${esc(tr('dirtyPill', { n: fmtNum(l.dirtyCount) }))}</span>
                    <span class="pill num">${esc(tr('aheadPill', { n: fmtNum(l.ahead) }))}</span>
                    ${l.sensitiveHits?.length ? `<span class="pill pill-err">${esc(tr('sensitivePill', { n: fmtNum(l.sensitiveHits.length) }))}</span>` : ''}
                  </div>
                  <div class="row-wrap">
                    ${!l.prunable ? `<button type="button" class="btn btn-sm" data-inspect-lane="${esc(l.path)}">${icon('git-pr', 13)} ${esc(tr('reviewShortBtn'))}</button>` : ''}
                    ${
                      !l.isMain
                        ? armed
                          ? `
                            <button type="button" class="btn btn-sm btn-danger" data-confirm-remove-lane="${esc(l.path)}">${esc(tr('confirmRemoveBtn'))}</button>
                            <button type="button" class="btn btn-sm btn-ghost" data-action="cancel-remove-lane">${esc(tr('cancelBtn'))}</button>
                          `
                          : `<button type="button" class="btn btn-sm btn-danger" data-arm-remove-lane="${esc(l.path)}">${icon('trash', 13)} ${esc(tr('removeBtn'))}</button>`
                        : ''
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `
        : state.opsSubTab === 'issues'
          ? `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">${icon('folder', 15)} ${esc(tr('issuesHeading'))}</h3>
        </div>
        ${
          !d.github?.available
            ? `<div class="empty">${esc(d.github?.error || tr('noIssues'))}</div>`
            : issues.length === 0
              ? `<div class="empty">${esc(tr('noIssues'))}</div>`
              : `<ul class="checklist">
                  ${issues
                    .map(
                      (it) => `
                    <li class="check-item" style="justify-content:space-between;align-items:center;">
                      <div style="min-width:0;flex:1;">
                        <div class="check-text"><span class="mono">#${fmtNum(it.number)}</span> ${esc(it.title)}</div>
                        <div class="row-wrap" style="margin-top:4px;">${(it.labels || []).map((lb) => `<span class="pill">${esc(lb)}</span>`).join('')}</div>
                      </div>
                      <button type="button" class="btn btn-sm btn-primary" data-import-issue="${Number(it.number)}" data-issue-title="${esc(it.title)}">${icon('play', 13)} ${esc(tr('dispatchIssueBtn'))}</button>
                    </li>
                  `
                    )
                    .join('')}
                </ul>`
        }
      </div>
    `
          : state.opsSubTab === 'health'
            ? `
      <div class="two-col">
        <div class="panel">
          <div class="panel-head">
            <h3 class="panel-title">${icon('check-shield', 15)} ${esc(tr('doctorHeading'))}</h3>
            <button type="button" class="btn btn-sm btn-primary" id="run-doctor-btn" ${state.doctorLoading ? 'disabled' : ''}>${esc(state.doctorLoading ? tr('checkingBtn') : tr('runDoctorBtn'))}</button>
          </div>
          ${
            state.doctor
              ? `<pre class="code-pre">${esc(JSON.stringify(state.doctor, null, 2))}</pre>`
              : `<div class="empty">${esc(tr('doctorEmpty'))}</div>`
          }
        </div>
        <div class="panel">
          <div class="panel-head">
            <h3 class="panel-title">${icon('radar', 15)} ${esc(tr('telemetryHeading', { days: fmtNum(state.telemetryDays) }))}</h3>
            <button type="button" class="btn btn-sm" id="run-telemetry-btn" ${state.telemetryLoading ? 'disabled' : ''}>${esc(state.telemetryLoading ? tr('scanningBtn') : tr('scanBtn'))}</button>
          </div>
          ${
            state.telemetry
              ? `<pre class="code-pre">${esc(JSON.stringify(state.telemetry, null, 2))}</pre>`
              : `<div class="empty">${esc(tr('telemetryEmpty'))}</div>`
          }
        </div>
      </div>
    `
            : `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">${icon('search', 15)} ${esc(tr('kbHeading'))}</h3>
        </div>
        <div class="row-wrap" style="margin-bottom:10px;">
          <input class="input" id="kb-query-input" style="flex:1;" value="${esc(state.kbQuery)}" placeholder="${esc(tr('kbPlaceholder'))}" />
          <button type="button" class="btn btn-primary" id="kb-search-btn" ${state.kbLoading ? 'disabled' : ''}>${esc(state.kbLoading ? tr('searchingBtn') : tr('searchBtn'))}</button>
        </div>
        ${
          state.kbResults
            ? state.kbResults.results?.length
              ? `<ul class="checklist">${state.kbResults.results
                  .map(
                    (r) => `<li class="check-item"><div class="check-body"><div class="check-text">${esc(r.heading || r.file || tr('kbEntryFallback'))}</div><div class="muted" style="font-size:12px;margin-top:3px;white-space:pre-wrap;">${esc(r.snippet || r.content || '')}</div></div></li>`
                  )
                  .join('')}</ul>`
              : `<div class="empty">${esc(state.kbResults.error || tr('kbNoHits'))}</div>`
            : `<div class="empty">${esc(tr('kbEmpty'))}</div>`
        }
      </div>
    `
    }
  `;
}

/* ==================== Root Render ==================== */
function renderHttpAuthGate() {
  rootEl.innerHTML = `
    <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:calc(16px + var(--safe-top)) 16px calc(16px + var(--safe-bottom));">
      <form class="panel auth-gate" id="http-auth-form">
        <div class="brand-mark" style="margin-bottom:14px;">
          <div class="brand-logo">${icon('smartphone', 16)}</div>
          <div>
            <div class="brand-title">${esc(tr('authTitle'))}</div>
            <div class="brand-ver">${esc(tr('authSub'))}</div>
          </div>
        </div>
        <p class="muted" style="margin:0 0 12px;font-size:13px;">${esc(tr('authDesc'))}</p>
        ${
          state.httpAuthError
            ? `<div class="banner banner-err" role="alert" style="margin-bottom:10px;"><span>${icon('alert', 14)} ${esc(state.httpAuthError)}</span></div>`
            : ''
        }
        <div class="field">
          <label for="http-token-input">${esc(tr('authLabel'))}</label>
          <input class="input mono" id="http-token-input" type="password" autocomplete="off" required placeholder="${esc(tr('authPlaceholder'))}" />
        </div>
        <div class="row-wrap" style="margin-top:12px;">
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%;" ${state.busyAction ? 'disabled' : ''}>
            ${icon('unlock', 15)} ${esc(state.busyAction ? tr('authVerifyingBtn') : tr('authUnlockBtn'))}
          </button>
        </div>
      </form>
    </div>
  `;
  document.getElementById('http-auth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tok = (document.getElementById('http-token-input')?.value || '').trim();
    if (!tok) return;
    state.httpToken = tok;
    state.httpAuthError = '';
    state.busyAction = true;
    renderHttpAuthGate();
    try {
      const updated = await callTool('get_ade_state', {});
      state.httpAuthRequired = false;
      state.busyAction = false;
      if (updated) applyData(updated);
    } catch (err) {
      state.busyAction = false;
      state.httpToken = '';
      state.httpAuthRequired = true;
      state.httpAuthError = err?.message || tr('errTokenExpired');
      renderHttpAuthGate();
    }
  });
}

function renderGoalEditorDrawer(d) {
  if (!state.showGoalEditor) return '';
  const bus = d.contextBus || {};
  const goal = bus.mainGoal || {};
  const digest = bus.repoDigest || {};
  const autopilot = bus.autopilot || {};
  const webhookOn = Boolean(d.kpis?.webhookConfigured);
  return `
    <form class="panel" id="goal-form">
      <div class="panel-head">
        <h2 class="panel-title">${icon('target', 15)} ${esc(tr('goalModalTitle'))}</h2>
        <div class="row-wrap">
          <span class="pill ${webhookOn ? 'pill-ok' : ''}">
            ${esc(webhookOn ? tr('webhookOn') : tr('webhookOff'))}
          </span>
          <button type="button" class="btn btn-sm btn-ghost" data-action="toggle-goal-editor">${icon('x', 13)}</button>
        </div>
      </div>
      <div class="form-grid">
        <div class="field" style="grid-column: 1 / -1;">
          <label for="goal-title-input">${esc(tr('goalTitleLabel'))}</label>
          <input class="input" id="goal-title-input" value="${esc(goal.title || '')}" placeholder="${esc(tr('goalTitlePlaceholder'))}" />
        </div>
        <div class="field">
          <label for="goal-scope-input">${esc(tr('goalScopeLabel'))}</label>
          <input class="input mono" id="goal-scope-input" value="${esc((goal.scopePaths || []).join(', '))}" placeholder="src/, tests/" />
        </div>
        <div class="field">
          <label for="goal-lock-select">${esc(tr('goalLockLabel'))}</label>
          <select class="select" id="goal-lock-select">
            <option value="true" ${goal.focusLock !== false ? 'selected' : ''}>${esc(tr('focusLockOn'))}</option>
            <option value="false" ${goal.focusLock === false ? 'selected' : ''}>${esc(tr('focusLockOff'))}</option>
          </select>
        </div>
        <div class="field">
          <label for="goal-autopilot-select">${esc(tr('autopilotLabel'))}</label>
          <select class="select" id="goal-autopilot-select">
            <option value="false" ${!autopilot.enabled ? 'selected' : ''}>${esc(tr('autopilotOff'))}</option>
            <option value="true" ${autopilot.enabled ? 'selected' : ''}>${esc(tr('autopilotOn'))}</option>
          </select>
        </div>
        <div class="field">
          <label for="goal-autopilot-target">${esc(tr('autopilotTargetLabel'))}</label>
          <select class="select" id="goal-autopilot-target">
            <option value="qa" ${autopilot.relayTarget !== 'redteam' ? 'selected' : ''}>${esc(tr('autopilotTargetQa'))}</option>
            <option value="redteam" ${autopilot.relayTarget === 'redteam' ? 'selected' : ''}>${esc(tr('autopilotTargetRed'))}</option>
          </select>
        </div>
        <div class="field">
          <label for="goal-autopilot-loops">${esc(tr('autopilotLoopsLabel'))}</label>
          <select class="select" id="goal-autopilot-loops">
            <option value="1" ${Number(autopilot.maxAutoLoops) === 1 ? 'selected' : ''}>${esc(tr('loopsOption', { n: 1 }))}</option>
            <option value="2" ${!autopilot.maxAutoLoops || Number(autopilot.maxAutoLoops) === 2 ? 'selected' : ''}>${esc(tr('loopsOption', { n: 2 }))}</option>
            <option value="3" ${Number(autopilot.maxAutoLoops) === 3 ? 'selected' : ''}>${esc(tr('loopsOption', { n: 3 }))}</option>
            <option value="4" ${Number(autopilot.maxAutoLoops) === 4 ? 'selected' : ''}>${esc(tr('loopsOption', { n: 4 }))}</option>
          </select>
        </div>
        <div class="field" style="grid-column: 1 / -1;">
          <label for="goal-digest-input">${esc(tr('digestLabel'))}</label>
          <textarea class="textarea" id="goal-digest-input" placeholder="${esc(tr('digestPlaceholder'))}">${esc(digest.summary || '')}</textarea>
        </div>
      </div>
      <div class="row-wrap" style="margin-top:10px;">
        <button type="submit" class="btn btn-primary" ${state.busyAction ? 'disabled' : ''}>${icon('check', 14)} ${esc(tr('saveBtn'))}</button>
        <button type="button" class="btn btn-ghost" data-action="toggle-goal-editor">${esc(tr('cancelBtn'))}</button>
      </div>
    </form>
  `;
}

function renderRejectFixStrip() {
  const rev = state.review;
  if (state.view !== 'review' || !rev || !state.showRejectFixStrip || !rev.linkedTask) return '';
  const botId = resolveTaskBotId(rev.linkedTask);
  const botShort = getBotShortName(botId);
  return `
    <form class="reject-fix-strip" id="reject-fix-form" role="region" aria-label="${esc(tr('rejectBtn'))}">
      <div class="row-wrap" style="justify-content:space-between;">
        <span style="font-size:12.5px;font-weight:600;">${icon('alert', 14)} ${esc(tr('rejectBtn'))} · ${esc(botShort)}</span>
        <button type="button" class="btn btn-sm btn-ghost" data-action="close-reject-strip" aria-label="${esc(tr('cancelBtn'))}">${icon('x', 13)}</button>
      </div>
      <input
        type="text"
        class="input"
        id="reject-reason-input"
        value="${esc(state.rejectReasonDraft)}"
        placeholder="${esc(tr('rejectReasonPlaceholder'))}"
        aria-label="${esc(tr('rejectReasonPlaceholder'))}"
      />
      <div class="row-wrap" style="justify-content:space-between;align-items:center;">
        <label class="remember-rule-row" style="margin-top:0;">
          <input type="checkbox" id="reject-remember-cb" ${state.rejectRememberRule ? 'checked' : ''} />
          <span>${esc(tr('rememberRuleLabel', { name: botShort }))}</span>
        </label>
        <button type="submit" class="btn btn-danger btn-sm" ${state.busyAction ? 'disabled' : ''}>
          ${icon('send', 13)} ${esc(tr('sendFixRequestBtn'))}
        </button>
      </div>
    </form>
  `;
}

function renderCustomBotModal() {
  if (!state.showBotModal) return '';
  const isEdit = Boolean(state.botModalEditId);
  const lineCount = state.botFormPlaybook ? state.botFormPlaybook.split(/\r?\n/).length : 0;
  const previewBot = { avatarStyle: state.botFormAvatar, accentColor: state.botFormAccent };

  return `
    <div class="modal-backdrop" id="bot-modal-backdrop" role="dialog" aria-modal="true" aria-label="${esc(isEdit ? tr('modalEditTitle') : tr('modalCreateTitle'))}">
      <form class="modal-card" id="custom-bot-form">
        <div class="panel-head" style="margin-bottom:0;">
          <h2 class="panel-title">${icon('sparkles', 15)} ${esc(isEdit ? tr('modalEditTitle') : tr('modalCreateTitle'))}</h2>
          <button type="button" class="btn btn-sm btn-ghost" data-action="close-bot-modal" aria-label="${esc(tr('cancelBtn'))}">${icon('x', 14)}</button>
        </div>

        <div class="bot-preview-box">
          ${botAvatar(previewBot, state.botPreviewState, 56)}
          <div style="min-width:0;flex:1;">
            <div style="font-size:14px;font-weight:600;">${esc(state.botFormName || tr('customBadge'))}</div>
            <div class="row-wrap" style="gap:4px;margin-top:6px;" role="group" aria-label="${esc(tr('previewStateAria'))}">
              ${PREVIEW_STATES.map((st) => {
                const key = `state${st[0].toUpperCase()}${st.slice(1)}`;
                return `<button type="button" class="btn btn-sm ${state.botPreviewState === st ? 'btn-primary' : 'btn-ghost'}" style="padding:3px 7px;font-size:11px;min-height:26px;" data-preview-state="${st}">${esc(tr(key))}</button>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="bot-name-input">${esc(tr('botNameLabel'))}</label>
            <input class="input" id="bot-name-input" required maxlength="48" value="${esc(state.botFormName)}" placeholder="Perf Auditor" />
          </div>
          <div class="field">
            <label for="bot-specialty-input">${esc(tr('botSpecialtyLabel'))}</label>
            <input class="input" id="bot-specialty-input" maxlength="160" value="${esc(state.botFormSpecialty)}" placeholder="Bundle size & render profiling" />
          </div>
          <div class="field">
            <label for="bot-route-select">${esc(tr('botRouteLabel'))}</label>
            <select class="select" id="bot-route-select">
              ${['neon', 'helium', 'carbon', 'hydrogen']
                .map((r) => `<option value="${r}" ${state.botFormRoute === r ? 'selected' : ''}>${r[0].toUpperCase()}${r.slice(1)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="field">
            <label for="bot-access-select">${esc(tr('botAccessLabel'))}</label>
            <select class="select" id="bot-access-select">
              <option value="false" ${!state.botFormReadOnly ? 'selected' : ''}>${esc(tr('writerBadge'))}</option>
              <option value="true" ${state.botFormReadOnly ? 'selected' : ''}>${esc(tr('auditorBadge'))}</option>
            </select>
          </div>
          <div class="field">
            <label for="bot-avatar-select">${esc(tr('botAvatarLabel'))}</label>
            <select class="select" id="bot-avatar-select">
              ${AVATAR_STYLES.map((st) => `<option value="${st}" ${state.botFormAvatar === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>${esc(tr('botAccentLabel'))}</label>
            <div class="swatch-row">
              ${ACCENT_PALETTE.map(
                (hex) => `<button type="button" class="color-swatch ${state.botFormAccent === hex ? 'selected' : ''}" style="background:${hex};" data-bot-accent="${hex}" aria-label="${hex}"></button>`
              ).join('')}
            </div>
          </div>
          <div class="field" style="grid-column:1 / -1;">
            <label for="bot-playbook-input">${esc(tr('botPlaybookLabel', { lines: Math.min(lineCount, 20) }))}</label>
            <textarea class="textarea mono" id="bot-playbook-input" style="min-height:84px;" placeholder="${esc(tr('botPlaybookPlaceholder'))}">${esc(state.botFormPlaybook)}</textarea>
          </div>
        </div>

        <div class="row-wrap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-ghost" data-action="close-bot-modal">${esc(tr('cancelBtn'))}</button>
          <button type="submit" class="btn btn-primary" ${state.busyAction ? 'disabled' : ''}>${icon('check', 14)} ${esc(tr('saveBotBtn'))}</button>
        </div>
      </form>
    </div>
  `;
}

function renderMemoryDrawer() {
  if (!state.memoryDrawerBotId) return '';
  const bot = getRoleInfo(state.memoryDrawerBotId);
  const botName = getBotDisplayName(bot);
  const lessons = state.memoryData?.lessons || [];
  const pbLines = state.memoryPlaybookDraft ? state.memoryPlaybookDraft.split(/\r?\n/).length : 0;

  return `
    <div class="drawer-backdrop" id="memory-drawer-backdrop" role="dialog" aria-modal="true" aria-label="${esc(tr('memoryDrawerTitle', { name: botName }))}">
      <div class="drawer-panel">
        <div class="panel-head" style="margin-bottom:0;">
          <div class="row-wrap" style="gap:9px;min-width:0;">
            ${botAvatar(bot, 'idle', 32)}
            <h2 class="panel-title">${esc(tr('memoryDrawerTitle', { name: botName }))}</h2>
          </div>
          <div class="row-wrap" style="gap:4px;">
            <button type="button" class="btn btn-sm btn-ghost" data-action="export-bot-memory" title="${esc(tr('exportLessonsBtn'))}">
              ${icon('download', 13)} ${esc(tr('exportLessonsBtn'))}
            </button>
            <button type="button" class="btn btn-sm btn-ghost" data-action="close-memory-drawer" aria-label="${esc(tr('cancelBtn'))}">${icon('x', 14)}</button>
          </div>
        </div>

        ${
          state.memoryLoading
            ? `<div class="empty">${esc(tr('loading'))}</div>`
            : `
          <form id="memory-playbook-form" class="field">
            <label for="memory-playbook-input">${esc(tr('botPlaybookLabel', { lines: Math.min(pbLines, 20) }))}</label>
            <textarea class="textarea mono" id="memory-playbook-input" style="min-height:92px;" placeholder="${esc(tr('botPlaybookPlaceholder'))}">${esc(state.memoryPlaybookDraft)}</textarea>
            <div class="row-wrap" style="margin-top:6px;">
              <button type="submit" class="btn btn-sm" ${state.busyAction ? 'disabled' : ''}>${icon('check', 13)} ${esc(tr('savePlaybookBtn'))}</button>
            </div>
          </form>

          <div style="border-top:1px solid var(--hairline);padding-top:12px;">
            <h3 class="panel-title" style="font-size:13px;margin-bottom:4px;">${icon('brain', 14)} ${esc(tr('lessonsHeading', { n: fmtNum(lessons.length) }))}</h3>
            <p class="subtle" style="margin:0 0 10px;font-size:11.5px;">${esc(tr('lessonsHint'))}</p>

            <form id="add-lesson-form" class="row-wrap" style="margin-bottom:10px;align-items:stretch;">
              <input class="input" id="add-lesson-input" style="flex:1;" value="${esc(state.newLessonDraft)}" placeholder="${esc(tr('addLessonPlaceholder'))}" maxlength="260" required />
              <button type="submit" class="btn btn-primary btn-sm" ${state.busyAction ? 'disabled' : ''}>${esc(tr('addLessonBtn'))}</button>
            </form>

            ${
              lessons.length === 0
                ? `<div class="empty">${esc(tr('emptyLessons'))}</div>`
                : `<div style="display:flex;flex-direction:column;gap:8px;">
                    ${lessons
                      .map((l) => {
                        const isEditing = state.editingLessonId === l.id;
                        const confirmDel = state.confirmDeleteLessonId === l.id;
                        return `
                          <div class="lesson-row">
                            <div class="row-wrap" style="justify-content:space-between;font-size:11px;">
                              <span class="mono subtle">${esc(l.id)} · ${esc(l.date)} · ${esc(l.source)}</span>
                              <div class="row-wrap" style="gap:4px;">
                                <button type="button" class="btn btn-sm btn-ghost" style="padding:2px 6px;min-height:24px;" data-edit-lesson="${esc(l.id)}">${esc(tr('editLessonBtn'))}</button>
                                ${
                                  confirmDel
                                    ? `<button type="button" class="btn btn-sm btn-danger" style="padding:2px 6px;min-height:24px;" data-confirm-delete-lesson="${esc(l.id)}">${esc(tr('confirmDeleteBotBtn'))}</button>`
                                    : `<button type="button" class="btn btn-sm btn-ghost" style="padding:2px 6px;min-height:24px;" data-arm-delete-lesson="${esc(l.id)}">${icon('trash', 12)}</button>`
                                }
                              </div>
                            </div>
                            ${
                              isEditing
                                ? `<div class="row-wrap" style="gap:6px;">
                                     <input class="input" data-edit-lesson-input="${esc(l.id)}" style="flex:1;" value="${esc(state.editingLessonText)}" maxlength="260" />
                                     <button type="button" class="btn btn-sm btn-primary" data-save-lesson="${esc(l.id)}">${esc(tr('saveLessonBtn'))}</button>
                                   </div>`
                                : `<div style="font-size:12.5px;overflow-wrap:anywhere;">${esc(l.text)}</div>`
                            }
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        `
        }
      </div>
    </div>
  `;
}

function render() {
  syncDocumentLocale();
  if (state.httpAuthRequired) {
    renderHttpAuthGate();
    return;
  }

  const d = state.data;
  if (!d) {
    rootEl.innerHTML = `<div class="stage-body"><div class="panel empty">${esc(tr('loading'))}</div></div>`;
    return;
  }

  const hasStickyBar = state.view === 'review' && Boolean(state.review);
  const viewTitles = {
    boss: tr('navMission'),
    crew: tr('navBotSquad'),
    bot: tr('navBotFull'),
    review: tr('navShipQueue'),
    ops: tr('navWorktrees'),
  };

  rootEl.innerHTML = `
    <div class="app-frame ${state.sidebarCollapsed ? 'sidebar-collapsed' : ''}">
      ${renderSidebar(d)}

      <main class="stage">
        <h1 class="sr-only">${esc(tr('appTitle'))} — ${esc(viewTitles[state.view] || tr('navBossFull'))}</h1>
        ${renderSlimFocusTopbar(d)}

        <div class="stage-body ${hasStickyBar ? 'has-sticky-bar' : ''}">
          ${renderGoalEditorDrawer(d)}

          ${
            state.showAddRepo
              ? `
            <form class="panel" id="add-repo-form">
              <div class="panel-head">
                <h2 class="panel-title">${icon('folder', 15)} ${esc(tr('addRepoHeading'))}</h2>
                <button type="button" class="btn btn-sm btn-ghost" data-action="toggle-add-repo">${icon('x', 13)}</button>
              </div>
              <div class="form-grid">
                <div class="field" style="grid-column:1 / -1;">
                  <label for="repo-path-input">${esc(tr('repoPathLabel'))}</label>
                  <input class="input mono" id="repo-path-input" required placeholder="/path/to/your-repo" />
                </div>
                <div class="field">
                  <label for="repo-label-input">${esc(tr('repoLabelLabel'))}</label>
                  <input class="input" id="repo-label-input" placeholder="my-webapp" />
                </div>
              </div>
              <div class="row-wrap" style="margin-top:10px;">
                <button type="submit" class="btn btn-primary">${icon('check', 14)} ${esc(tr('verifyRegisterBtn'))}</button>
              </div>
            </form>
          `
              : ''
          }

          ${
            state.errorBanner
              ? `
            <div class="banner banner-err" role="alert">
              <span>${icon('alert', 14)} ${esc(state.errorBanner)}</span>
              <button type="button" class="btn btn-sm btn-ghost" data-action="dismiss-error" aria-label="${esc(tr('closeBtn'))}">${icon('x', 13)}</button>
            </div>
          `
              : ''
          }

          ${
            state.view === 'boss'
              ? renderBossView(d)
              : state.view === 'crew'
                ? renderCrewView(d)
                : state.view === 'bot'
                  ? renderBotWorkspaceView(d)
                  : state.view === 'review'
                    ? renderReviewView(d)
                    : renderOpsView(d)
          }
        </div>

        ${renderRejectFixStrip()}
        ${renderReviewStickyBar()}
        ${renderMobileBottomNav(d)}
      </main>
    </div>
    ${renderProofLightbox()}
    ${renderCustomBotModal()}
    ${renderMemoryDrawer()}
  `;

  bindEvents();
  flushMotionKeys();
}

function scrollStageToTop() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  const body = rootEl.querySelector('.stage-body');
  if (body) body.scrollTop = 0;
}

/* ==================== Event Binding ==================== */
function bindEvents() {
  // Workspace switches
  for (const id of ['ws-select', 'ws-select-mobile']) {
    const sel = document.getElementById(id);
    if (sel) {
      sel.addEventListener('change', (e) => {
        state.review = null;
        state.selectedTaskId = '';
        state.view = 'boss';
        state.verifyPreset = 'auto';
        state.doctor = null;
        state.telemetry = null;
        state.kbResults = null;
        state.newChecklistText = '';
        state.showGoalEditor = false;
        state.showBotOverflowMenu = false;
        state.showPrForm = false;
        state.lightboxProofIdx = -1;
        state.confirmAbortTaskId = '';
        state.confirmRemoveLanePath = '';
        state.unblockRememberRule = false;
        state.rejectRememberRule = false;
        state.showRejectFixStrip = false;
        state.rejectReasonDraft = '';
        state.showBotModal = false;
        state.memoryDrawerBotId = '';
        state.memoryData = null;
        state.confirmDeleteBotId = '';
        state.confirmDeleteLessonId = '';
        state.editingLessonId = '';
        state.manualRole = '';
        state.composerOwned = '';
        state.composerChecklistText = '';
        const nextWs = e.target.value;
        if (!nextWs) return;
        const existingLabel = (state.data?.workspaces || []).find((w) => w.path === nextWs)?.name || '';
        runExclusive(async () => {
          try {
            await callTool('register_workspace', existingLabel ? { path: nextWs, label: existingLabel } : { path: nextWs });
          } catch {
            // allow switching to auto-discovered folder even if register rejects
          }
          await refreshWorkspace(nextWs);
        });
      });
    }
  }

  // Language switcher (9 locales, sidebar + mobile topbar, persisted in localStorage)
  for (const lid of ['lang-select', 'lang-select-mobile']) {
    document.getElementById(lid)?.addEventListener('change', (e) => {
      state.locale = saveLocale(e.target.value);
      syncDocumentLocale();
      render();
    });
  }

  // Collapse sidebar & Dark/Light toggle
  rootEl.querySelectorAll('[data-action="toggle-sidebar"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      saveBoolStorage(SIDEBAR_STORAGE_KEY, state.sidebarCollapsed);
      render();
    });
  });

  rootEl.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      saveThemeStorage(state.theme);
      applyUiTheme(state.theme);
      render();
    });
  });

  // Bot Squad toggles, Custom Bot modal & Memory Drawer
  rootEl.querySelectorAll('[data-toggle-squad]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const botId = btn.getAttribute('data-toggle-squad') || '';
      const ws = state.data?.workspace;
      if (!botId || !ws) return;
      const cur = new Set(Array.isArray(state.data?.activeSquad) ? state.data.activeSquad : (state.data?.botCatalog || []).map((b) => b.id));
      if (cur.has(botId)) {
        if (cur.size <= 1) {
          showToast(tr('toastSquadMinOne'));
          return;
        }
        cur.delete(botId);
      } else {
        cur.add(botId);
      }
      const nextIds = Array.from(cur);
      runExclusive(async () => {
        await callTool('set_active_squad', { workspace: ws, botIds: nextIds });
        await refreshWorkspace(ws, { silent: true });
        showToast(tr('toastSquadUpdated', { n: nextIds.length }));
      });
    });
  });

  rootEl.querySelectorAll('[data-action="open-create-bot"]').forEach((btn) => {
    btn.addEventListener('click', () => openCreateBotModal(null));
  });
  rootEl.querySelectorAll('[data-edit-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bot = (state.data?.botCatalog || []).find((b) => b.id === btn.getAttribute('data-edit-bot'));
      if (bot) openCreateBotModal(bot);
    });
  });
  rootEl.querySelectorAll('[data-arm-delete-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.confirmDeleteBotId = btn.getAttribute('data-arm-delete-bot') || '';
      render();
    });
  });
  rootEl.querySelectorAll('[data-action="cancel-delete-bot"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.confirmDeleteBotId = '';
      render();
    });
  });
  rootEl.querySelectorAll('[data-confirm-delete-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const botId = btn.getAttribute('data-confirm-delete-bot') || '';
      const ws = state.data?.workspace;
      if (!botId) return;
      runExclusive(async () => {
        await callTool('delete_custom_bot', { botId });
        state.confirmDeleteBotId = '';
        if (state.manualRole === botId) state.manualRole = '';
        await refreshWorkspace(ws, { silent: true });
        showToast(tr('toastBotDeleted'));
      });
    });
  });
  rootEl.querySelectorAll('[data-quick-dispatch-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const botId = btn.getAttribute('data-quick-dispatch-bot') || '';
      state.manualRole = botId;
      state.proMode = true;
      saveProMode(true);
      state.view = 'boss';
      render();
      document.getElementById('boss-mission-input')?.focus();
    });
  });
  rootEl.querySelectorAll('[data-open-memory]').forEach((btn) => {
    btn.addEventListener('click', () => openMemoryDrawer(btn.getAttribute('data-open-memory') || ''));
  });
  rootEl.querySelectorAll('[data-action="close-bot-modal"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.showBotModal = false;
      render();
    });
  });
  document.getElementById('bot-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target?.id === 'bot-modal-backdrop') {
      state.showBotModal = false;
      render();
    }
  });
  rootEl.querySelectorAll('[data-preview-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.botPreviewState = btn.getAttribute('data-preview-state') || 'idle';
      render();
    });
  });
  document.getElementById('bot-name-input')?.addEventListener('input', (e) => {
    state.botFormName = e.target.value;
  });
  document.getElementById('bot-specialty-input')?.addEventListener('input', (e) => {
    state.botFormSpecialty = e.target.value;
  });
  document.getElementById('bot-route-select')?.addEventListener('change', (e) => {
    state.botFormRoute = e.target.value;
  });
  document.getElementById('bot-access-select')?.addEventListener('change', (e) => {
    state.botFormReadOnly = e.target.value === 'true';
  });
  document.getElementById('bot-avatar-select')?.addEventListener('change', (e) => {
    state.botFormAvatar = e.target.value;
    render();
  });
  rootEl.querySelectorAll('[data-bot-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.botFormAccent = btn.getAttribute('data-bot-accent') || '#5e6ad2';
      render();
    });
  });
  document.getElementById('bot-playbook-input')?.addEventListener('input', (e) => {
    state.botFormPlaybook = e.target.value;
  });
  document.getElementById('custom-bot-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ws = state.data?.workspace;
    const payload = {
      ...(state.botModalEditId ? { id: state.botModalEditId } : {}),
      name: state.botFormName.trim(),
      specialty: state.botFormSpecialty.trim(),
      modelRoute: state.botFormRoute,
      readOnly: state.botFormReadOnly,
      avatarStyle: state.botFormAvatar,
      accentColor: state.botFormAccent,
      playbook: state.botFormPlaybook,
    };
    if (!payload.name) return;
    runExclusive(async () => {
      const res = await callTool('save_custom_bot', payload);
      state.showBotModal = false;
      await refreshWorkspace(ws, { silent: true });
      showToast(tr('toastBotSaved', { name: res?.bot?.name || payload.name }));
    });
  });

  // Memory Drawer events
  rootEl.querySelectorAll('[data-action="close-memory-drawer"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.memoryDrawerBotId = '';
      state.memoryData = null;
      render();
    });
  });
  document.getElementById('memory-drawer-backdrop')?.addEventListener('click', (e) => {
    if (e.target?.id === 'memory-drawer-backdrop') {
      state.memoryDrawerBotId = '';
      state.memoryData = null;
      render();
    }
  });
  document.getElementById('memory-playbook-input')?.addEventListener('input', (e) => {
    state.memoryPlaybookDraft = e.target.value;
  });
  document.getElementById('memory-playbook-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const botId = state.memoryDrawerBotId;
    if (!botId) return;
    const bot = getRoleInfo(botId);
    runExclusive(async () => {
      const res = await callTool('save_custom_bot', {
        id: botId,
        name: bot.isCustom ? bot.name : undefined,
        specialty: bot.isCustom ? bot.specialty : undefined,
        modelRoute: bot.isCustom ? bot.modelRoute : undefined,
        readOnly: bot.isCustom ? bot.readOnly : undefined,
        avatarStyle: bot.isCustom ? bot.avatarStyle : undefined,
        accentColor: bot.isCustom ? bot.accentColor : undefined,
        playbook: state.memoryPlaybookDraft,
      });
      await refreshWorkspace(state.data?.workspace, { silent: true });
      if (state.memoryData && state.memoryDrawerBotId === botId) {
        state.memoryData = { ...state.memoryData, playbook: res?.playbook ?? state.memoryPlaybookDraft };
      }
      state.memoryPlaybookDraft = res?.playbook ?? state.memoryPlaybookDraft;
      showToast(tr('toastPlaybookSaved', { lines: res?.lineCount || Math.min(state.memoryPlaybookDraft.split(/\r?\n/).length, 20) }));
    });
  });
  document.getElementById('add-lesson-input')?.addEventListener('input', (e) => {
    state.newLessonDraft = e.target.value;
  });
  document.getElementById('add-lesson-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const botId = state.memoryDrawerBotId;
    const text = state.newLessonDraft.trim();
    if (!botId || !text) return;
    runExclusive(async () => {
      await callTool('add_bot_lesson', { botId, text, source: 'manual', humanConfirmed: true });
      state.newLessonDraft = '';
      const fresh = await callTool('list_bot_memory', { botId });
      state.memoryData = fresh;
      await refreshWorkspace(state.data?.workspace, { silent: true });
      showToast(tr('toastLessonSaved', { name: getBotShortName(botId) }));
    });
  });
  rootEl.querySelectorAll('[data-edit-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lid = btn.getAttribute('data-edit-lesson') || '';
      const found = (state.memoryData?.lessons || []).find((l) => l.id === lid);
      if (!found) return;
      state.editingLessonId = state.editingLessonId === lid ? '' : lid;
      state.editingLessonText = found.text;
      render();
    });
  });
  rootEl.querySelectorAll('[data-edit-lesson-input]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      state.editingLessonText = e.target.value;
    });
  });
  rootEl.querySelectorAll('[data-save-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lid = btn.getAttribute('data-save-lesson') || '';
      const botId = state.memoryDrawerBotId;
      const text = state.editingLessonText.trim();
      if (!botId || !lid || !text) return;
      runExclusive(async () => {
        await callTool('update_bot_lesson', { botId, lessonId: lid, text });
        state.editingLessonId = '';
        state.memoryData = await callTool('list_bot_memory', { botId });
        showToast(tr('toastLessonUpdated'));
      });
    });
  });
  rootEl.querySelectorAll('[data-arm-delete-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.confirmDeleteLessonId = btn.getAttribute('data-arm-delete-lesson') || '';
      render();
    });
  });
  rootEl.querySelectorAll('[data-confirm-delete-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lid = btn.getAttribute('data-confirm-delete-lesson') || '';
      const botId = state.memoryDrawerBotId;
      if (!botId || !lid) return;
      runExclusive(async () => {
        await callTool('delete_bot_lesson', { botId, lessonId: lid });
        state.confirmDeleteLessonId = '';
        state.memoryData = await callTool('list_bot_memory', { botId });
        await refreshWorkspace(state.data?.workspace, { silent: true });
        showToast(tr('toastLessonDeleted'));
      });
    });
  });
  rootEl.querySelectorAll('[data-action="export-bot-memory"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const md = state.memoryData?.exportMarkdown || '';
      copyText(md, tr('toastLessonExported'));
    });
  });

  // Simple Mode 3-step cards (Plan / Build / Ship)
  rootEl.querySelectorAll('[data-simple-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = btn.getAttribute('data-simple-step');
      if (step === 'plan') {
        dispatchFromBoss('architect');
      } else if (step === 'build') {
        dispatchFromBoss('coder');
      } else if (step === 'ship') {
        const lanes = (state.data?.lanes?.lanes || []).filter((l) => !l.prunable);
        if (lanes.length === 0) {
          showToast(tr('toastNoLaneYet'));
          return;
        }
        const target = state.selectedLanePath && lanes.some((l) => l.path === state.selectedLanePath)
          ? state.selectedLanePath
          : lanes.find((l) => !l.isMain)?.path || lanes[0].path;
        state.view = 'review';
        state.selectedLanePath = target;
        render();
        scrollStageToTop();
        loadLaneReview(target);
      }
    });
  });

  // Primary nav
  rootEl.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-nav');
      state.view = target;
      state.showPrForm = false;
      state.showRejectFixStrip = false;
      state.rejectReasonDraft = '';
      state.rejectRememberRule = false;
      state.showBotOverflowMenu = false;
      state.lightboxProofIdx = -1;
      render();
      scrollStageToTop();
      if (target === 'review' && state.selectedLanePath) {
        loadLaneReview(state.selectedLanePath);
      }
    });
  });

  // Open specific Bot workspace
  rootEl.querySelectorAll('[data-open-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedTaskId = btn.getAttribute('data-open-bot') || '';
      state.view = 'bot';
      state.showBotOverflowMenu = false;
      state.showRedirectForm = false;
      state.showUnblockForm = false;
      state.unblockRememberRule = false;
      state.showHandoffForm = false;
      state.newChecklistText = '';
      state.confirmAbortTaskId = '';
      render();
      scrollStageToTop();
    });
  });

  // Refresh & Emergency Stop
  document.getElementById('refresh-btn')?.addEventListener('click', () => {
    refreshWorkspace(state.data?.workspace);
  });

  document.getElementById('emergency-stop-btn')?.addEventListener('click', () => {
    const d = state.data;
    if (!requireWorkspaceOrPrompt()) return;
    const nextPaused = !Boolean(d.contextBus?.mainGoal?.bossPaused);
    runExclusive(async () => {
      const res = await callTool('boss_emergency_stop', {
        workspace: d.workspace,
        paused: nextPaused,
        reason: nextPaused ? tr('globalStopReasonOn') : tr('globalStopReasonOff'),
      });
      await refreshWorkspace(d.workspace, { silent: true });
      showToast(tr(nextPaused ? 'toastStoppedAll' : 'toastResumedAll', { n: res.affected }));
    });
  });

  // Generic UI toggles
  rootEl.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const act = btn.getAttribute('data-action');
      if (act === 'toggle-add-repo') {
        state.showAddRepo = !state.showAddRepo;
        render();
        if (state.showAddRepo) setTimeout(() => document.getElementById('repo-path-input')?.focus(), 40);
      } else if (act === 'dismiss-error') {
        state.errorBanner = '';
        render();
      } else if (act === 'toggle-goal-editor') {
        state.showGoalEditor = !state.showGoalEditor;
        render();
      } else if (act === 'toggle-pro-mode') {
        state.proMode = !state.proMode;
        saveProMode(state.proMode);
        render();
      } else if (act === 'toggle-advanced-composer') {
        state.showAdvancedComposer = !state.showAdvancedComposer;
        render();
      } else if (act === 'clear-manual-role') {
        state.manualRole = '';
        render();
      } else if (act === 'focus-composer') {
        state.view = 'boss';
        state.showBotOverflowMenu = false;
        render();
        scrollStageToTop();
        document.getElementById('boss-mission-input')?.focus();
      } else if (act === 'toggle-poll') {
        state.autoPoll = !state.autoPoll;
        syncAutoPoll();
        render();
      } else if (act === 'toggle-bot-overflow') {
        e.stopPropagation();
        state.showBotOverflowMenu = !state.showBotOverflowMenu;
        state.confirmAbortTaskId = '';
        render();
      } else if (act === 'toggle-unblock-form') {
        state.showUnblockForm = !state.showUnblockForm;
        state.unblockRememberRule = false;
        state.showBotOverflowMenu = false;
        render();
        if (state.showUnblockForm) document.getElementById('unblock-hint-input')?.focus();
      } else if (act === 'toggle-redirect-form') {
        state.showRedirectForm = !state.showRedirectForm;
        state.showBotOverflowMenu = false;
        render();
      } else if (act === 'toggle-handoff-form') {
        state.showHandoffForm = !state.showHandoffForm;
        state.showBotOverflowMenu = false;
        render();
      } else if (act === 'toggle-new-lane') {
        state.showNewLaneForm = !state.showNewLaneForm;
        render();
      } else if (act === 'toggle-review-gates') {
        state.reviewGatesExpanded = !state.reviewGatesExpanded;
        render();
      } else if (act === 'close-lightbox') {
        state.lightboxProofIdx = -1;
        render();
      } else if (act === 'arm-abort') {
        e.stopPropagation();
        state.confirmAbortTaskId = btn.getAttribute('data-task-id') || '';
        render();
      } else if (act === 'cancel-abort') {
        e.stopPropagation();
        state.confirmAbortTaskId = '';
        render();
      } else if (act === 'cancel-remove-lane') {
        state.confirmRemoveLanePath = '';
        render();
      } else if (act === 'lock-http-session') {
        lockHttpSession(tr('toastLocked'));
      } else if (act === 'copy-bot-prompt') {
        state.showBotOverflowMenu = false;
        const tid = btn.getAttribute('data-task-id') || '';
        const ws = state.data?.workspace;
        if (!ws || !tid) return;
        try {
          const res = await callTool('compile_bot_prompt', { workspace: ws, taskId: tid });
          if (res?.prompt) await copyText(res.prompt, tr('toastCopied', { tok: res.estTokens }));
        } catch (err) {
          state.errorBanner = err?.message || String(err);
        }
        render();
      }
    });
  });

  // Add repo form (preserve trailing spaces in directory name!)
  document.getElementById('add-repo-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawPath = (document.getElementById('repo-path-input')?.value || '').replace(/[\r\n]+$/g, '');
    const label = (document.getElementById('repo-label-input')?.value || '').trim();
    if (!rawPath) return;
    runExclusive(async () => {
      const res = await callTool('register_workspace', { path: rawPath, label });
      state.showAddRepo = false;
      await refreshWorkspace(res.workspace, { silent: true });
      showToast(tr('toastRepoAdded', { label: res.label }));
    });
  });

  // Main Goal + Shared Digest form
  document.getElementById('goal-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ws = state.data?.workspace;
    if (!requireWorkspaceOrPrompt()) return;
    const title = (document.getElementById('goal-title-input')?.value || '').trim();
    const scopeRaw = (document.getElementById('goal-scope-input')?.value || '').trim();
    const focusLock = document.getElementById('goal-lock-select')?.value !== 'false';
    const autopilotEnabled = document.getElementById('goal-autopilot-select')?.value === 'true';
    const autopilotTarget = document.getElementById('goal-autopilot-target')?.value || 'qa';
    const autopilotMaxLoops = Number(document.getElementById('goal-autopilot-loops')?.value || 2);
    const digest = (document.getElementById('goal-digest-input')?.value || '').trim();
    runExclusive(async () => {
      await callTool('boss_set_main_goal', {
        workspace: ws,
        title: title || undefined,
        scopePaths: scopeRaw ? scopeRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
        focusLock,
        autopilotEnabled,
        autopilotTarget,
        autopilotMaxLoops,
        repoDigestSummary: digest,
      });
      state.showGoalEditor = false;
      await refreshWorkspace(ws, { silent: true });
      showToast(autopilotEnabled ? tr('toastGoalSavedAp') : tr('toastGoalSaved'));
    });
  });

  // Boss 1-line Voice-First command bar with CJK/IME guard
  const missionEl = document.getElementById('boss-mission-input');
  if (missionEl) {
    missionEl.addEventListener('input', (e) => {
      state.missionInput = e.target.value;
    });
    missionEl.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        dispatchFromBoss(state.proMode ? '' : 'coder');
      }
    });
  }
  document.getElementById('boss-quick-go-btn')?.addEventListener('click', () => dispatchFromBoss(state.proMode ? '' : 'coder'));
  document.getElementById('composer-owned-input')?.addEventListener('input', (e) => {
    state.composerOwned = e.target.value;
  });
  document.getElementById('composer-checklist-input')?.addEventListener('input', (e) => {
    state.composerChecklistText = e.target.value;
  });
  document.getElementById('boss-dispatch-btn')?.addEventListener('click', () => dispatchFromBoss());

  rootEl.querySelectorAll('[data-boss-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedMode = btn.getAttribute('data-boss-mode') || 'auto';
      state.manualRole = '';
      render();
    });
  });

  rootEl.querySelectorAll('[data-pick-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = btn.getAttribute('data-pick-role') || '';
      state.manualRole = state.manualRole === picked ? '' : picked;
      render();
    });
  });

  // Inline spin-paused unblock hint + Enter to unblock (with CJK/IME guard)
  rootEl.querySelectorAll('[data-inline-unblock-input]').forEach((inp) => {
    const tid = inp.getAttribute('data-inline-unblock-input') || '';
    inp.addEventListener('input', (e) => {
      state.inlineHints[tid] = e.target.value;
    });
    inp.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        submitInlineUnblock(tid);
      }
    });
  });

  rootEl.querySelectorAll('[data-inline-remember]').forEach((cb) => {
    const tid = cb.getAttribute('data-inline-remember') || '';
    cb.addEventListener('change', (e) => {
      state.inlineRemember[tid] = Boolean(e.target.checked);
    });
  });

  rootEl.querySelectorAll('[data-inline-unblock-submit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.getAttribute('data-inline-unblock-submit') || '';
      submitInlineUnblock(tid);
    });
  });

  // Single-Bot controls (Pause / Resume / Unblock / Recall / Abort)
  rootEl.querySelectorAll('[data-bot-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-bot-action');
      const taskId = btn.getAttribute('data-task-id');
      const ws = state.data?.workspace;
      if (!action || !taskId || !ws) return;
      runExclusive(async () => {
        await callTool('boss_control_bot', { taskId, action });
        state.confirmAbortTaskId = '';
        state.showBotOverflowMenu = false;
        await refreshWorkspace(ws, { silent: true });
        const keyMap = {
          pause: 'toastBotPause',
          resume: 'toastBotResume',
          unblock: 'toastBotUnblock',
          recall: 'toastBotRecall',
          abort: 'toastBotAbort',
        };
        showToast(keyMap[action] ? tr(keyMap[action]) : tr('genericOk'));
      });
    });
  });

  // Unblock form inside Bot Workspace (with human-confirmed Remember Rule toggle)
  document.getElementById('unblock-remember-cb')?.addEventListener('change', (e) => {
    state.unblockRememberRule = Boolean(e.target.checked);
  });
  document.getElementById('unblock-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const task = getSelectedTask();
    const hint = (document.getElementById('unblock-hint-input')?.value || '').trim();
    const rememberRule = Boolean(state.unblockRememberRule);
    if (!task) return;
    if (isTaskSpinOrBreaker(task) && !hint) {
      showToast(tr('toastUnblockReq'));
      return;
    }
    const botId = resolveTaskBotId(task);
    runExclusive(async () => {
      await callTool('boss_control_bot', { taskId: task.id, action: 'unblock', notes: hint });
      if (rememberRule && hint) {
        await callTool('add_bot_lesson', { botId, text: hint, source: 'unlock', humanConfirmed: true });
      }
      state.showUnblockForm = false;
      state.unblockRememberRule = false;
      await refreshWorkspace(state.data?.workspace, { silent: true });
      showToast(rememberRule && hint ? tr('toastLessonSaved', { name: getBotShortName(botId) }) : tr('toastUnblocked'));
    });
  });

  // Redirect form
  document.getElementById('redirect-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const task = getSelectedTask();
    if (!task) return;
    const title = (document.getElementById('redirect-title-input')?.value || '').trim();
    const ownedRaw = (document.getElementById('redirect-owned-input')?.value || '').trim();
    const hint = (document.getElementById('redirect-hint-input')?.value || '').trim();
    runExclusive(async () => {
      await callTool('boss_control_bot', {
        taskId: task.id,
        action: 'redirect',
        title: title || undefined,
        ownedFiles: ownedRaw ? ownedRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
        notes: hint,
      });
      state.showRedirectForm = false;
      await refreshWorkspace(state.data?.workspace, { silent: true });
      showToast(tr('toastRedirected'));
    });
  });

  // Handoff form
  document.getElementById('handoff-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const task = getSelectedTask();
    const ws = state.data?.workspace;
    if (!task || !ws) return;
    const toRole = document.getElementById('handoff-role-select')?.value || 'redteam';
    const nextAction = (document.getElementById('handoff-next-input')?.value || '').trim();
    const summary = (document.getElementById('handoff-summary-input')?.value || '').trim();
    if (!summary) return;

    runExclusive(async () => {
      const hRes = await callTool('boss_publish_handoff', {
        workspace: ws,
        fromTaskId: task.id,
        fromRole: resolveTaskBotId(task),
        toRole,
        summary,
        changedFiles: task.ownedFiles || [],
        verifyRef: task.lastVerify?.ok ? `${task.lastVerify.cmd} exit 0` : '',
        nextAction,
      });

      const nextRoleInfo = getRoleInfo(toRole);
      const nextTaskRes = await callTool('ledger_upsert_task', {
        workspace: ws,
        title: nextAction || task.title,
        botRole: toRole,
        botModel: nextRoleInfo.modelRoute || nextRoleInfo.fallbackModel || nextRoleInfo.tier,
        source: 'handoff',
        worktreePath: '',
        reviewTargetLane: task.worktreePath || ws,
        branch: task.branch || '',
        parentTaskId: task.id,
        handoffId: hRes.handoff.id,
      });

      const compiled = await callTool('compile_bot_prompt', {
        workspace: ws,
        taskId: nextTaskRes.task.id,
        role: toRole,
        worktreePath: task.worktreePath || ws,
        branch: task.branch || '',
        handoffId: hRes.handoff.id,
      });

      await launchBackgroundWithFallback({
        promptText: compiled.prompt,
        taskId: nextTaskRes.task.id,
        title: `${roleShortOf(toRole, nextRoleInfo.shortName)} · ${task.id}`,
        model: compiled.model,
        role: toRole,
      });

      state.showHandoffForm = false;
      state.showRedirectForm = false;
      state.showUnblockForm = false;
      state.showBotOverflowMenu = false;
      state.newChecklistText = '';
      state.confirmAbortTaskId = '';
      await refreshWorkspace(ws, { silent: true });
      state.selectedTaskId = nextTaskRes.task.id;
      state.justDispatchedTaskId = nextTaskRes.task.id;
      showToast(tr('toastHandoffDone', { tok: hRes.handoff.estTokens, role: roleNameOf(toRole, nextRoleInfo.enName) }), 2000);
    });
  });

  // Checklist actions
  const addChecklist = () => {
    const task = getSelectedTask();
    const input = document.getElementById('new-checklist-input');
    const text = (input?.value || '').trim();
    if (!task || !text) return;
    runExclusive(async () => {
      await callTool('task_update_checklist', { taskId: task.id, op: 'add', text });
      state.newChecklistText = '';
      await refreshWorkspace(state.data?.workspace, { silent: true });
    });
  };
  document.getElementById('add-checklist-btn')?.addEventListener('click', addChecklist);
  const chkInput = document.getElementById('new-checklist-input');
  if (chkInput) {
    chkInput.addEventListener('input', (e) => {
      state.newChecklistText = e.target.value;
    });
    chkInput.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        addChecklist();
      }
    });
  }

  rootEl.querySelectorAll('[data-check-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = getSelectedTask();
      const itemId = btn.getAttribute('data-check-toggle');
      if (!task || !itemId) return;
      runExclusive(async () => {
        await callTool('task_update_checklist', { taskId: task.id, op: 'toggle', itemId });
        await refreshWorkspace(state.data?.workspace, { silent: true });
      });
    });
  });

  rootEl.querySelectorAll('[data-check-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = getSelectedTask();
      const itemId = btn.getAttribute('data-check-remove');
      if (!task || !itemId) return;
      runExclusive(async () => {
        await callTool('task_update_checklist', { taskId: task.id, op: 'remove', itemId });
        await refreshWorkspace(state.data?.workspace, { silent: true });
      });
    });
  });

  // Verify from Bot workspace
  rootEl.querySelectorAll('[data-run-verify-lane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wt = btn.getAttribute('data-run-verify-lane');
      const taskId = btn.getAttribute('data-task-id');
      const ws = state.data?.workspace;
      if (!ws || !wt) return;
      runExclusive(async () => {
        state.verifyRunning = true;
        render();
        try {
          const res = await callTool('run_lane_verify', { workspace: ws, worktreePath: wt, preset: 'auto', taskId });
          if (state.data?.workspace !== ws) return;
          await refreshWorkspace(ws, { silent: true });
          if (res.autoPaused) {
            showToast(tr('toastVerifyPaused'), 4000);
          } else if (res.blockedByChecklist) {
            showToast(tr('toastVerifyBlockedJobs', { n: res.pendingChecklistCount }), 4000);
          } else if (res.autoRelay?.triggered) {
            showToast(
              tr('toastVerifyRelay', { tok: res.autoRelay.handoff?.estTokens || 120, role: roleNameOf(res.autoRelay.toRole) }),
              4200
            );
          } else {
            showToast(res.verifyResult.ok ? tr('toastVerifyOk') : tr('toastVerifyFail', { code: res.verifyResult.exitCode }));
          }
        } finally {
          state.verifyRunning = false;
        }
      });
    });
  });

  // Inspect lane shortcut
  rootEl.querySelectorAll('[data-inspect-lane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wt = btn.getAttribute('data-inspect-lane');
      state.selectedLanePath = wt;
      state.verifyPreset = 'auto';
      state.view = 'review';
      state.showBotOverflowMenu = false;
      render();
      scrollStageToTop();
      loadLaneReview(wt);
    });
  });

  // Review view controls
  document.getElementById('review-lane-select')?.addEventListener('change', (e) => {
    state.verifyPreset = 'auto';
    loadLaneReview(e.target.value);
  });
  document.getElementById('review-reload-btn')?.addEventListener('click', () => loadLaneReview(state.selectedLanePath));
  document.getElementById('verify-preset-select')?.addEventListener('change', (e) => {
    state.verifyPreset = e.target.value;
  });
  document.getElementById('run-verify-btn')?.addEventListener('click', () => {
    const ws = state.data?.workspace;
    const targetLane = state.selectedLanePath;
    if (!ws || !targetLane) return;
    runExclusive(async () => {
      state.verifyRunning = true;
      render();
      try {
        const res = await callTool('run_lane_verify', {
          workspace: ws,
          worktreePath: targetLane,
          preset: state.verifyPreset,
          taskId: state.review?.linkedTask?.id,
        });
        if (state.data?.workspace !== ws) return;
        await refreshWorkspace(ws, { silent: true });
        if (res.verifyResult?.ok) {
          for (const k of Array.from(state.animatedKeys)) {
            if (k.startsWith('gates:') || k.startsWith('gate-tiles:')) state.animatedKeys.delete(k);
          }
        }
        if (state.selectedLanePath === targetLane) {
          await loadLaneReview(targetLane);
        }
        showToast(
          res.autoRelay?.triggered
            ? tr('toastVerifyRelay', { tok: res.autoRelay.handoff?.estTokens || 120, role: roleShortOf(res.autoRelay.toRole) })
            : res.verifyResult.ok
              ? tr('toastVerifyOk')
              : tr('toastVerifyFail', { code: res.verifyResult.exitCode })
        );
      } finally {
        state.verifyRunning = false;
      }
    });
  });
  document.getElementById('attach-review-btn')?.addEventListener('click', attachReviewContext);
  document.getElementById('mark-reviewed-btn')?.addEventListener('click', () => {
    const tid = state.review?.linkedTask?.id;
    if (!tid) return;
    runExclusive(async () => {
      await callTool('ledger_transition_task', { taskId: tid, toStatus: 'blind_reviewed', notes: tr('markReviewedNote') });
      await refreshWorkspace(state.data?.workspace, { silent: true });
      await loadLaneReview(state.selectedLanePath);
      showToast(tr('toastRedApproved'));
    });
  });
  document.getElementById('reject-review-btn')?.addEventListener('click', () => {
    state.showRejectFixStrip = !state.showRejectFixStrip;
    state.rejectRememberRule = false;
    render();
    if (state.showRejectFixStrip) {
      document.getElementById('reject-reason-input')?.focus();
    }
  });
  rootEl.querySelectorAll('[data-action="close-reject-strip"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.showRejectFixStrip = false;
      state.rejectRememberRule = false;
      render();
    });
  });
  document.getElementById('reject-reason-input')?.addEventListener('input', (e) => {
    state.rejectReasonDraft = e.target.value;
  });
  document.getElementById('reject-remember-cb')?.addEventListener('change', (e) => {
    state.rejectRememberRule = Boolean(e.target.checked);
  });
  document.getElementById('reject-fix-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const linked = state.review?.linkedTask;
    if (!linked?.id) return;
    const reason = state.rejectReasonDraft.trim() || tr('rejectNote');
    const rememberRule = Boolean(state.rejectRememberRule && state.rejectReasonDraft.trim());
    const botId = resolveTaskBotId(linked);
    runExclusive(async () => {
      const res = await callTool('ledger_transition_task', {
        taskId: linked.id,
        toStatus: 'running',
        reviewRejected: true,
        notes: reason,
      });
      if (rememberRule) {
        await callTool('add_bot_lesson', { botId, text: state.rejectReasonDraft.trim(), source: 'fix', humanConfirmed: true });
      }
      state.showRejectFixStrip = false;
      state.rejectReasonDraft = '';
      state.rejectRememberRule = false;
      await refreshWorkspace(state.data?.workspace, { silent: true });
      await loadLaneReview(state.selectedLanePath);
      if (res?.autopilot?.pausedForBoss) {
        showToast(tr('toastBounceCap', { cur: res.autopilot.loopCount, max: res.autopilot.maxAutoLoops }), 4200);
      } else if (res?.autopilot?.action === 'bounced_to_implementer') {
        showToast(tr('toastBounced', { cur: res.autopilot.loopCount, max: res.autopilot.maxAutoLoops }), 3800);
      } else {
        showToast(rememberRule ? tr('toastLessonSaved', { name: getBotShortName(botId) }) : tr('toastRejected'));
      }
    });
  });
  document.getElementById('toggle-pr-form-btn')?.addEventListener('click', () => {
    state.showPrForm = !state.showPrForm;
    render();
    if (state.showPrForm) {
      document.getElementById('draft-pr-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('pr-title-input')?.focus();
    }
  });
  document.getElementById('cancel-pr-form-btn')?.addEventListener('click', () => {
    state.showPrForm = false;
    render();
  });
  document.getElementById('draft-pr-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ws = state.data?.workspace;
    const targetLane = state.selectedLanePath;
    if (!ws || !targetLane) return;
    const title = (document.getElementById('pr-title-input')?.value || '').trim();
    const body = (document.getElementById('pr-body-input')?.value || '').trim();
    runExclusive(async () => {
      state.prSubmitting = true;
      render();
      try {
        const res = await callTool('create_lane_draft_pr', {
          workspace: ws,
          worktreePath: targetLane,
          title,
          body,
          taskId: state.review?.linkedTask?.id,
        });
        if (state.data?.workspace !== ws) return;
        state.showPrForm = false;
        await refreshWorkspace(ws, { silent: true });
        if (state.selectedLanePath === targetLane) {
          await loadLaneReview(targetLane);
        }
        showToast(tr('toastPrCreated', { url: res.prUrl }), 4500);
      } finally {
        state.prSubmitting = false;
      }
    });
  });

  // Diff disclosure persistence
  const diffDisc = document.getElementById('diff-disclosure');
  if (diffDisc) {
    diffDisc.addEventListener('toggle', () => {
      state.showDiffDetails = diffDisc.open;
    });
  }

  // Visual proof lightbox open & backdrop close
  rootEl.querySelectorAll('[data-open-proof-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lightboxProofIdx = Number(btn.getAttribute('data-open-proof-idx'));
      render();
    });
  });
  document.getElementById('proof-lightbox')?.addEventListener('click', (e) => {
    if (e.target?.id === 'proof-lightbox') {
      state.lightboxProofIdx = -1;
      render();
    }
  });

  rootEl.querySelectorAll('[data-open-file]').forEach((btn) => {
    btn.addEventListener('click', () => openFileInPane(btn.getAttribute('data-open-file')));
  });

  // Ops view events
  rootEl.querySelectorAll('[data-ops-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.opsSubTab = btn.getAttribute('data-ops-tab') || 'lanes';
      render();
    });
  });

  document.getElementById('prune-orphans-btn')?.addEventListener('click', () => {
    const ws = state.data?.workspace;
    if (!requireWorkspaceOrPrompt()) return;
    runExclusive(async () => {
      const res = await callTool('prune_orphan_lanes', { workspace: ws });
      await refreshWorkspace(ws, { silent: true });
      showToast(tr('toastPruned', { n: res.prunedCount }));
    });
  });

  document.getElementById('new-lane-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ws = state.data?.workspace;
    const slug = (document.getElementById('lane-slug-input')?.value || '').trim();
    const taskTitle = (document.getElementById('lane-title-input')?.value || '').trim();
    const ownedRaw = (document.getElementById('lane-owned-input')?.value || '').trim();
    if (!ws || !slug) return;
    runExclusive(async () => {
      const res = await callTool('create_worktree_lane', {
        workspace: ws,
        slug,
        createTask: true,
        taskTitle: taskTitle || slug,
        botRole: 'coder',
        ownedFiles: ownedRaw ? ownedRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
      });
      state.showNewLaneForm = false;
      state.newChecklistText = '';
      state.showRedirectForm = false;
      state.showUnblockForm = false;
      state.confirmAbortTaskId = '';
      await refreshWorkspace(ws, { silent: true });
      if (res.linkedTask?.id) {
        state.selectedTaskId = res.linkedTask.id;
        state.justDispatchedTaskId = res.linkedTask.id;
        state.view = 'bot';
      }
      showToast(tr('toastLaneCreated', { branch: res.lane.branch }), 2000);
    });
  });

  rootEl.querySelectorAll('[data-arm-remove-lane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.confirmRemoveLanePath = btn.getAttribute('data-arm-remove-lane') || '';
      render();
    });
  });

  rootEl.querySelectorAll('[data-confirm-remove-lane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wt = btn.getAttribute('data-confirm-remove-lane');
      const ws = state.data?.workspace;
      if (!ws || !wt) return;
      runExclusive(async () => {
        await callTool('remove_worktree_lane', { workspace: ws, worktreePath: wt, deleteBranch: false, force: false });
        state.confirmRemoveLanePath = '';
        await refreshWorkspace(ws, { silent: true });
        showToast(tr('toastLaneRemoved'));
      });
    });
  });

  rootEl.querySelectorAll('[data-import-issue]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const num = Number(btn.getAttribute('data-import-issue'));
      const title = btn.getAttribute('data-issue-title') || `Issue #${num}`;
      const ws = state.data?.workspace;
      if (!requireWorkspaceOrPrompt()) return;
      runExclusive(async () => {
        const res = await callTool('create_worktree_lane', {
          workspace: ws,
          slug: `issue-${num}`,
          createTask: true,
          taskTitle: `#${num} ${title}`,
          source: 'github_issue',
          issueNumber: num,
          botRole: 'coder',
        });
        state.newChecklistText = '';
        state.showRedirectForm = false;
        state.showUnblockForm = false;
        state.confirmAbortTaskId = '';
        await refreshWorkspace(ws, { silent: true });
        if (res.linkedTask?.id) {
          state.selectedTaskId = res.linkedTask.id;
          state.justDispatchedTaskId = res.linkedTask.id;
          state.view = 'bot';
        }
        showToast(tr('toastIssueLane', { num }), 2000);
      });
    });
  });

  document.getElementById('run-doctor-btn')?.addEventListener('click', async () => {
    state.doctorLoading = true;
    render();
    try {
      state.doctor = await callTool('run_harness_doctor', { workspace: state.data?.workspace });
    } catch (err) {
      state.doctor = { healthy: false, error: err.message };
    } finally {
      state.doctorLoading = false;
      render();
    }
  });

  document.getElementById('run-telemetry-btn')?.addEventListener('click', async () => {
    state.telemetryLoading = true;
    render();
    try {
      state.telemetry = await callTool('get_telemetry', { days: state.telemetryDays });
    } catch (err) {
      state.telemetry = { ok: false, error: err.message };
    } finally {
      state.telemetryLoading = false;
      render();
    }
  });

  const doKbSearch = async () => {
    const q = (document.getElementById('kb-query-input')?.value || '').trim();
    state.kbQuery = q;
    if (!q) return;
    state.kbLoading = true;
    render();
    try {
      state.kbResults = await callTool('search_knowledge', { query: q, limit: 6 });
    } catch (err) {
      state.kbResults = { ok: false, error: err.message, results: [] };
    } finally {
      state.kbLoading = false;
      render();
    }
  };
  document.getElementById('kb-search-btn')?.addEventListener('click', doKbSearch);
  document.getElementById('kb-query-input')?.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      doKbSearch();
    }
  });
}

// Global click-outside & Escape handler for overflow menu and proof lightbox
document.addEventListener('click', (e) => {
  if (state.showBotOverflowMenu && !e.target.closest?.('.overflow-wrap')) {
    state.showBotOverflowMenu = false;
    state.confirmAbortTaskId = '';
    render();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.showBotModal) {
      state.showBotModal = false;
      render();
    } else if (state.memoryDrawerBotId) {
      state.memoryDrawerBotId = '';
      state.memoryData = null;
      render();
    } else if (state.showRejectFixStrip) {
      state.showRejectFixStrip = false;
      state.rejectRememberRule = false;
      render();
    } else if (state.lightboxProofIdx >= 0) {
      state.lightboxProofIdx = -1;
      render();
    } else if (state.showBotOverflowMenu) {
      state.showBotOverflowMenu = false;
      state.confirmAbortTaskId = '';
      render();
    }
  }
});

/* ==================== Boot ==================== */
async function boot() {
  applyUiTheme(state.theme);
  const transportMeta = document.querySelector('meta[name="ade-transport"]')?.getAttribute('content');
  if (transportMeta === 'http') {
    state.transportMode = 'http';
    state.httpAuthRequired = true;
    render();
    return;
  }

  if (window.__ADE_PREVIEW_STATE__) {
    state.transportMode = 'preview';
    if (window.__ADE_PREVIEW_REVIEW__) {
      state.review = window.__ADE_PREVIEW_REVIEW__;
    }
    applyData(window.__ADE_PREVIEW_STATE__);
    return;
  }

  try {
    await app.connect();
    state.connected = true;
    const caps = app.getHostCapabilities() || {};
    state.canSendMessage = Boolean(caps.message);
    state.canUpdateContext = Boolean(caps.updateModelContext);
    state.canOpenLinks = Boolean(caps.openLinks);

    applyHostContext(app.getHostContext());

    if (!state.data) {
      await refreshWorkspace(undefined, { silent: true });
    }
  } catch (err) {
    state.errorBanner = tr('connectErr', { msg: err?.message || err });
    render();
  }
}

boot();
