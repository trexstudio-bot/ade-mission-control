import fs from 'node:fs';
import path from 'node:path';
import {
  assertSafeRepoPath,
  canonicalPath,
  isForbiddenPath,
  normalizeComparePath,
  readJsonStrict,
  safeExec,
  withFileLock,
  writeJsonAtomic,
} from './security.mjs';

const SKIP_CHILD_DIRS = new Set([
  '.git',
  '.agents',
  'node_modules',
  'backups',
  'dist',
  'docs',
  'global-plugin',
  'offline-exports',
  'scripts',
  'templates',
]);

function registryPath(dataDir) {
  return path.join(dataDir, 'workspaces.json');
}

function loadRegistry(dataDir) {
  const raw = readJsonStrict(registryPath(dataDir), null);
  if (raw && typeof raw === 'object' && Array.isArray(raw.registered)) {
    return {
      version: 3,
      activeWorkspace: typeof raw.activeWorkspace === 'string' ? raw.activeWorkspace : '',
      registered: raw.registered.filter((r) => r && typeof r.path === 'string'),
    };
  }
  return { version: 3, activeWorkspace: '', registered: [] };
}

function saveRegistry(dataDir, reg) {
  writeJsonAtomic(registryPath(dataDir), {
    version: 3,
    activeWorkspace: reg.activeWorkspace || '',
    registered: reg.registered || [],
  });
}

function quickBranch(dirPath) {
  const res = safeExec('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: dirPath, timeout: 2500 });
  return res.ok ? res.stdout.trim() : '';
}

function isExistingGitDir(dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) return false;
    const real = fs.realpathSync(dirPath);
    if (isForbiddenPath(real)) return false;
    return fs.existsSync(path.join(real, '.git'));
  } catch {
    return false;
  }
}

export function discoverDefaultWorkspaces() {
  const envRoots = String(process.env.ADE_DISCOVERY_ROOTS || '')
    .split(path.delimiter)
    .map((p) => p.replace(/[\r\n]+$/g, ''))
    .filter(Boolean);

  const seeds = [process.env.ADE_WORKSPACE, ...envRoots, process.cwd()].filter(Boolean);

  const found = [];
  const seen = new Set();

  function addIfValid(candidatePath, discoveredLabel = '') {
    if (!isExistingGitDir(candidatePath)) return;
    const real = canonicalPath(candidatePath);
    const key = normalizeComparePath(real);
    if (seen.has(key)) return;
    seen.add(key);
    found.push({
      path: real,
      label: discoveredLabel || path.basename(real.trim()) || real,
      discovered: true,
    });
  }

  for (const seed of seeds) {
    addIfValid(seed);
    try {
      if (fs.existsSync(seed) && fs.statSync(seed).isDirectory()) {
        for (const ent of fs.readdirSync(seed, { withFileTypes: true })) {
          if (!ent.isDirectory() || ent.name.startsWith('.') || SKIP_CHILD_DIRS.has(ent.name)) continue;
          const childPath = path.join(seed, ent.name);
          if (isExistingGitDir(childPath)) {
            addIfValid(childPath, ent.name);
          }
        }
      }
    } catch {
      // ignore unreadable directories
    }
  }

  return found;
}

export function listWorkspaces(dataDir, activePath = '') {
  const reg = loadRegistry(dataDir);
  const activeKey = activePath ? normalizeComparePath(activePath) : reg.activeWorkspace ? normalizeComparePath(reg.activeWorkspace) : '';
  const merged = [];
  const seen = new Set();

  const addEntry = (item, registered) => {
    try {
      if (!item?.path || !fs.existsSync(item.path) || !fs.statSync(item.path).isDirectory()) return;
      const real = canonicalPath(item.path);
      if (isForbiddenPath(real)) return;
      const key = normalizeComparePath(real);
      if (seen.has(key)) return;
      seen.add(key);
      const isGit = fs.existsSync(path.join(real, '.git'));
      merged.push({
        path: real,
        name: item.label || path.basename(real.trim()) || real,
        branch: isGit ? quickBranch(real) : '',
        isGit,
        registered,
        active: activeKey === key,
      });
    } catch {
      // ignore missing/inaccessible entries
    }
  };

  for (const item of reg.registered) addEntry(item, true);
  for (const item of discoverDefaultWorkspaces()) addEntry(item, false);

  return merged;
}

export function resolveActiveWorkspace(dataDir, requestedPath, { persist = false } = {}) {
  const reg = loadRegistry(dataDir);
  const firstRegistered = reg.registered.find((r) => r && r.path)?.path || '';
  const candidates = [
    requestedPath,
    reg.activeWorkspace,
    process.env.ADE_WORKSPACE,
    process.cwd(),
    firstRegistered,
  ].filter(Boolean);

  for (const cand of candidates) {
    try {
      if (fs.existsSync(cand) && fs.statSync(cand).isDirectory()) {
        const real = fs.realpathSync(cand);
        if (isForbiddenPath(real)) continue;
        if (persist && requestedPath && normalizeComparePath(real) !== normalizeComparePath(reg.activeWorkspace || '')) {
          withFileLock(registryPath(dataDir), () => {
            const latest = loadRegistry(dataDir);
            latest.activeWorkspace = real;
            saveRegistry(dataDir, latest);
          });
        }
        return real;
      }
    } catch {
      // continue
    }
  }
  const cwdReal = canonicalPath(process.cwd());
  if (!isForbiddenPath(cwdReal)) return cwdReal;
  return '';
}

export function registerWorkspace(dataDir, candidatePath, label = '') {
  const repoRoot = assertSafeRepoPath(candidatePath);
  const cleanLabel = String(label || '').trim().slice(0, 60) || path.basename(repoRoot.trim()) || repoRoot;

  withFileLock(registryPath(dataDir), () => {
    const reg = loadRegistry(dataDir);
    const key = normalizeComparePath(repoRoot);
    const existing = reg.registered.find((r) => normalizeComparePath(r.path) === key);
    if (existing) {
      existing.label = cleanLabel;
      existing.path = repoRoot;
    } else {
      reg.registered.push({
        path: repoRoot,
        label: cleanLabel,
        addedAt: new Date().toISOString(),
      });
    }
    reg.activeWorkspace = repoRoot;
    saveRegistry(dataDir, reg);
  });

  return {
    ok: true,
    workspace: repoRoot,
    label: cleanLabel,
    workspaces: listWorkspaces(dataDir, repoRoot),
  };
}

export function removeWorkspace(dataDir, targetPath) {
  if (!targetPath || typeof targetPath !== 'string' || !targetPath.replace(/[\r\n]+$/g, '')) {
    throw new Error('必須提供要移除嘅倉庫路徑');
  }
  const cleaned = targetPath.replace(/[\r\n]+$/g, '');
  let removed = 0;
  withFileLock(registryPath(dataDir), () => {
    const reg = loadRegistry(dataDir);
    const key = normalizeComparePath(cleaned);
    const before = reg.registered.length;
    reg.registered = reg.registered.filter((r) => normalizeComparePath(r.path) !== key);
    removed = before - reg.registered.length;
    if (normalizeComparePath(reg.activeWorkspace || '') === key) {
      reg.activeWorkspace = '';
    }
    saveRegistry(dataDir, reg);
  });

  return {
    ok: true,
    removed,
    workspaces: listWorkspaces(dataDir),
  };
}
