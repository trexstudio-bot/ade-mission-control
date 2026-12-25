import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BOT_CATALOG, TEAM_RECIPES } from './bots.mjs';
import { getWorkspaceBus } from './context_bus.mjs';
import { listTasks, summarizeLedger } from './ledger.mjs';
import { isWebhookConfigured } from './notify.mjs';
import { readJsonSafe, resolvePython, safeExec, safeExecAsync, sanitizeUntrustedText } from './security.mjs';
import { listSessions } from './sessions.mjs';
import { listLanes } from './worktrees.mjs';
import { listWorkspaces, resolveActiveWorkspace } from './workspaces.mjs';

const HOME = os.homedir();
const HARNESS_SCRIPTS = path.join(HOME, '.gemini', 'config', 'plugins', 'agy-harness', 'scripts');

function runPython(scriptArgs, options = {}) {
  const py = resolvePython();
  return safeExec(py.cmd, [...py.prefix, ...scriptArgs], options);
}

function countLines(txt) {
  if (!txt) return 0;
  return txt.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

function readTextSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return '';
  }
}

function parseFeatures(workspace) {
  const raw = readJsonSafe(path.join(workspace, 'features.json'), null);
  const items = Array.isArray(raw) ? raw : Array.isArray(raw?.features) ? raw.features : [];
  return items
    .filter((it) => it && typeof it === 'object')
    .map((it, idx) => ({
      id: sanitizeUntrustedText(it.id || `F${String(idx + 1).padStart(3, '0')}`, 32),
      category: sanitizeUntrustedText(it.category || 'core', 40),
      title: sanitizeUntrustedText(it.feature || it.description || it.name || it.title || '未命名功能', 240),
      passes: it.passes === true,
      verifySteps: Array.isArray(it.verify_steps) ? it.verify_steps.map((s) => sanitizeUntrustedText(s, 200)) : [],
    }));
}

function parseTaskPlan(workspace) {
  const txt = readTextSafe(path.join(workspace, 'task_plan.md'));
  if (!txt) return { title: '', pending: [], done: [] };
  const lines = txt.split(/\r?\n/);
  const titleLine = lines.find((l) => l.startsWith('# ')) || '';
  const title = sanitizeUntrustedText(titleLine.replace(/^#\s+/, '').trim(), 200);
  const pending = [];
  const done = [];
  let section = '一般任務';

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      section = sanitizeUntrustedText(trimmed.replace(/^#{2,3}\s+/, '').trim(), 120);
      continue;
    }
    if (trimmed.startsWith('- [ ] ')) {
      pending.push({ section, text: sanitizeUntrustedText(trimmed.slice(6).trim(), 320) });
    } else if (trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ')) {
      done.push({ section, text: sanitizeUntrustedText(trimmed.slice(6).trim(), 320) });
    }
  }
  return { title, pending, done };
}

function parseProgress(workspace) {
  const txt = readTextSafe(path.join(workspace, 'progress.md'));
  if (!txt) return { lines: 0, lastDate: '', stage: '', nextSteps: [] };
  const lines = txt.split(/\r?\n/);
  let lastDate = '';
  let stage = '';
  let inNext = false;
  const nextSteps = [];

  for (const line of lines) {
    const s = line.trim();
    if (!lastDate && s.includes('日期：')) lastDate = sanitizeUntrustedText(s.replace(/^[-\s]*日期：/, '').trim(), 40);
    if (!stage && s.includes('當前階段：')) stage = sanitizeUntrustedText(s.replace(/^[-\s]*當前階段：/, '').trim(), 220);
    if (s.startsWith('## ')) {
      inNext = s.includes('下一步') || s.toLowerCase().includes('next');
      continue;
    }
    if (inNext && (s.startsWith('- ') || s.startsWith('* ') || /^\d+\.\s+/.test(s))) {
      nextSteps.push(sanitizeUntrustedText(s.replace(/^(?:[-*]|\d+\.)\s+/, '').trim(), 280));
    }
  }
  return { lines: countLines(txt), lastDate, stage, nextSteps };
}

function inspectGitSummary(workspace) {
  const hasGit = fs.existsSync(path.join(workspace, '.git'));
  if (!hasGit) {
    return { isRepo: false, branch: '', dirtyFiles: [], recentCommits: [] };
  }

  const st = safeExec('git', ['status', '--porcelain=v1', '-b'], { cwd: workspace, timeout: 4000 });
  const stLines = st.ok ? st.stdout.split(/\r?\n/).filter(Boolean) : [];
  const branch = sanitizeUntrustedText((stLines[0] || '').replace(/^##\s+/, '').trim(), 120);
  const dirtyFiles = stLines.slice(1).map((ln) => ({
    code: ln.slice(0, 2).trim() || '??',
    path: sanitizeUntrustedText(ln.slice(3).trim(), 240),
  }));

  const log = safeExec('git', ['log', '--oneline', '-n', '8'], { cwd: workspace, timeout: 4000 });
  const recentCommits = log.ok
    ? log.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((ln) => {
          const sp = ln.indexOf(' ');
          return {
            hash: ln.slice(0, sp),
            message: sanitizeUntrustedText(ln.slice(sp + 1), 220),
          };
        })
    : [];

  return { isRepo: true, branch, dirtyFiles, recentCommits };
}

function inspectGithubIssues(workspace) {
  const res = safeExec(
    'gh',
    ['issue', 'list', '--state', 'open', '--limit', '15', '--json', 'number,title,labels,url,updatedAt'],
    { cwd: workspace, timeout: 5000 }
  );
  if (!res.ok) {
    return {
      available: false,
      error: sanitizeUntrustedText((res.stderr || res.stdout || 'gh CLI 不可用或未設遠端').trim().split('\n')[0], 200),
      issues: [],
    };
  }
  try {
    const parsed = JSON.parse(res.stdout || '[]');
    return {
      available: true,
      error: '',
      issues: parsed.map((it) => ({
        number: Number(it.number),
        title: sanitizeUntrustedText(it.title, 200),
        url: String(it.url || ''),
        updatedAt: String(it.updatedAt || ''),
        labels: (it.labels || []).map((l) => sanitizeUntrustedText(l.name, 40)).filter(Boolean),
      })),
    };
  } catch {
    return { available: false, error: 'GitHub Issues JSON 解析失敗', issues: [] };
  }
}

function inspectEnvironment(workspace) {
  const agentsTxt = readTextSafe(path.join(workspace, 'AGENTS.md'));
  const profileState = readJsonSafe(path.join(workspace, '.agents', '.profile-state.json'), null);
  const harnessPkg = readJsonSafe(path.join(HOME, '.gemini', 'config', 'plugins', 'agy-harness', 'plugin.json'), null);
  const pkg = readJsonSafe(path.join(workspace, 'package.json'), null);
  return {
    agentsLines: countLines(agentsTxt),
    profile: profileState?.active_profile || profileState?.profile || 'minimal',
    harnessVersion: harnessPkg?.version || '獨立模式',
    hasDockerSandbox:
      fs.existsSync(path.join(workspace, 'docker-compose.sandbox.yml')) ||
      fs.existsSync(path.join(workspace, 'Dockerfile')),
    hasVerifyScript: Boolean(pkg?.scripts?.verify),
    hasTrailingSpace: workspace.endsWith(' '),
  };
}

export function getKnowledgeStats() {
  const script = path.join(HARNESS_SCRIPTS, 'kb_search.py');
  if (!fs.existsSync(script)) {
    return { ok: false, files_count: 0, sections_count: 0, files: [] };
  }
  const res = runPython([script, 'stats', '--json'], { timeout: 8000 });
  if (!res.ok) return { ok: false, error: res.stderr.trim(), files_count: 0, sections_count: 0, files: [] };
  try {
    return { ok: true, ...JSON.parse(res.stdout) };
  } catch {
    return { ok: false, files_count: 0, sections_count: 0, files: [] };
  }
}

export function searchKnowledge(query, limit = 5) {
  const script = path.join(HARNESS_SCRIPTS, 'kb_search.py');
  if (!fs.existsSync(script)) {
    return { ok: false, error: '未偵測到跨專案經驗庫索引腳本', results: [] };
  }
  const safeLimit = Math.min(Math.max(Math.trunc(Number(limit) || 5), 1), 20);
  const res = runPython([script, 'search', '--limit', String(safeLimit), '--json', '--', String(query || '')], {
    timeout: 8000,
  });
  if (!res.ok) return { ok: false, error: res.stderr.trim(), results: [] };
  try {
    return { ok: true, ...JSON.parse(res.stdout) };
  } catch {
    return { ok: false, error: '搜尋結果解析失敗', results: [] };
  }
}

export async function runHarnessDoctor(dataDir, workspacePath) {
  const workspace = resolveActiveWorkspace(dataDir, workspacePath);
  const script = path.join(HARNESS_SCRIPTS, 'harness_doctor.py');
  if (!fs.existsSync(script)) {
    return {
      healthy: true,
      optionalMissing: true,
      note: 'Optional agy-harness plugin not installed; ADE core control plane is healthy.',
      checks: [],
    };
  }
  const py = resolvePython();
  const res = await safeExecAsync(py.cmd, [...py.prefix, script, '--workspace', workspace, '--json'], { timeout: 20000 });
  if (res.timedOut) {
    return {
      healthy: false,
      timedOut: true,
      error: 'Optional agy-harness doctor timed out after 20s (MCP server stayed responsive).',
      checks: [],
    };
  }
  const raw = res.stdout.trim();
  if (!raw) {
    return { healthy: false, error: (res.stderr || '執行失敗').trim(), checks: [] };
  }
  try {
    return JSON.parse(raw);
  } catch {
    return { healthy: false, error: 'Doctor JSON 解析失敗', checks: [] };
  }
}

export function getTelemetry(days = 7) {
  const script = path.join(HARNESS_SCRIPTS, 'transcript_audit.py');
  if (!fs.existsSync(script)) {
    return { ok: false, error: '未安裝選配嘅遙測審計腳本' };
  }
  const safeDays = Math.min(Math.max(Math.trunc(Number(days) || 7), 1), 365);
  const res = runPython([script, '--days', String(safeDays), '--json'], { timeout: 15000 });
  if (!res.ok) return { ok: false, error: (res.stderr || '遙測掃描失敗').trim() };
  try {
    return { ok: true, days: safeDays, ...JSON.parse(res.stdout) };
  } catch {
    return { ok: false, error: '遙測 JSON 解析失敗' };
  }
}

export async function getAdeState(dataDir, workspacePath, { persistWorkspace = false } = {}) {
  const workspace = resolveActiveWorkspace(dataDir, workspacePath, { persist: persistWorkspace });
  const workspaces = listWorkspaces(dataDir, workspace);
  const emptyRepo = !workspace;
  const features = emptyRepo ? [] : parseFeatures(workspace);
  const taskPlan = emptyRepo ? { pending: [], done: [] } : parseTaskPlan(workspace);
  const progress = emptyRepo ? [] : parseProgress(workspace);
  const gitSummary = emptyRepo ? { isRepo: false, branch: '', head: '', dirtyFiles: [], recentCommits: [] } : inspectGitSummary(workspace);
  const laneInfo = emptyRepo ? { isRepo: false, lanes: [], orphanCount: 0 } : listLanes(dataDir, workspace);
  const github = emptyRepo ? { available: false, issues: [], error: '' } : inspectGithubIssues(workspace);
  const env = emptyRepo ? {} : inspectEnvironment(workspace);
  const kbStats = getKnowledgeStats();
  const tasks = emptyRepo ? [] : listTasks(dataDir, workspace);
  const ledgerSummary = summarizeLedger(tasks);
  const sessions = await listSessions({ limit: 15 });
  const contextBus = getWorkspaceBus(dataDir, workspace);

  return {
    version: '3.2.0',
    generatedAt: new Date().toISOString(),
    workspace,
    workspaceName: path.basename(workspace.trim()) || workspace,
    workspaces,
    botCatalog: BOT_CATALOG,
    teamRecipes: TEAM_RECIPES,
    contextBus,
    kpis: {
      ledgerTotal: ledgerSummary.total,
      ledgerActive: ledgerSummary.scoped + ledgerSummary.running + ledgerSummary.verified + ledgerSummary.blind_reviewed,
      ledgerVerified: ledgerSummary.verified + ledgerSummary.blind_reviewed,
      ledgerDraftPr: ledgerSummary.draft_pr_ready,
      readyToShip: ledgerSummary.readyToShip,
      breakerTripped: ledgerSummary.breakerTripped,
      pausedBots: ledgerSummary.paused,
      spinPaused: ledgerSummary.spinPaused,
      loopPaused: ledgerSummary.loopPaused,
      autopilotEnabled: Boolean(contextBus.autopilot?.enabled),
      webhookConfigured: isWebhookConfigured(),
      estTokensSaved: contextBus.metrics?.estTokensSaved || 0,
      emptyMovementsBlocked: contextBus.metrics?.emptyMovementsBlocked || 0,
      prematureClosesBlocked: contextBus.metrics?.prematureClosesBlocked || 0,
      featuresTotal: features.length,
      featuresPassed: features.filter((f) => f.passes).length,
      planPending: taskPlan.pending.length,
      planDone: taskPlan.done.length,
      openIssues: github.issues.length,
      worktrees: laneInfo.lanes.length,
      activeLanes: laneInfo.lanes.filter((l) => !l.isMain && !l.prunable).length,
      orphanLanes: laneInfo.orphanCount,
      dirtyFiles: gitSummary.dirtyFiles.length,
      sessionsTotal: sessions.sessions.length,
      sessionsRunning: sessions.runningCount,
      kbSections: kbStats.sections_count || 0,
    },
    ledger: {
      summary: ledgerSummary,
      tasks,
    },
    lanes: laneInfo,
    features,
    taskPlan,
    progress,
    git: {
      ...gitSummary,
      baseBranch: laneInfo.baseBranch,
      worktrees: laneInfo.lanes,
    },
    github,
    sessions,
    env,
    kbStats,
  };
}
