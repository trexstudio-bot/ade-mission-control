import fs from 'node:fs';
import path from 'node:path';
import {
  getCustomBot,
  getTaskBotBindings,
  listBotLessons,
} from './bot_memory.mjs';
import {
  BOT_ROLE_MAP,
  RELAYABLE_AUTOPILOT_ROLES,
  compileBotPrompt,
  resolveAutopilotNextRole,
} from './bots.mjs';
import {
  getWorkspaceBus,
  publishHandoff,
  recordAutopilotEvent,
  recordOptimizationEvent,
} from './context_bus.mjs';
import {
  TERMINAL_STATUSES,
  assertNotBreakerTripped,
  assertTaskControllable,
  checkOwnershipConflicts,
  checkOwnershipViolations,
  claimAutoRelayDispatch,
  findTaskForLane,
  getIncompleteChecklist,
  getTask,
  recordAutoRelayDispatch,
  recordVerifyResult,
  releaseAutoRelayClaim,
  transitionTask,
  upsertTask,
} from './ledger.mjs';
import {
  VISUAL_PROOF_MAX_FILE_BYTES,
  VISUAL_PROOF_MAX_TOTAL_BYTES,
  assertSafeBranchName,
  assertSafeRepoPath,
  assertSafeSlug,
  canonicalPath,
  isWithinDir,
  normalizeComparePath,
  readJsonSafe,
  readJsonStrict,
  readSafeVisualProof,
  repoSlugForPath,
  resolveNpmInvocation,
  resolvePython,
  safeExec,
  safeExecAsync,
  sanitizeUntrustedText,
  scanSensitivePaths,
  shortHash,
  toFileUri,
  withFileLock,
  writeJsonAtomic,
} from './security.mjs';

const MAX_DIFF_BYTES = 48 * 1024;
const MAX_VERIFY_OUTPUT_CHARS = 6000;
const MAX_VISUAL_PROOF_COUNT = 4;
const MAX_VISUAL_SCAN_ENTRIES = 400;
const MAX_VISUAL_SCAN_DEPTH = 4;

const VISUAL_SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.venv',
  'venv',
  '__pycache__',
  'coverage',
  'vendor',
  '.cache',
]);

const VISUAL_PRIORITY_DIRS = [
  '.ade/proofs',
  '.ade/screenshots',
  'screenshots',
  'docs/screenshots',
  'visual-proof',
  'qa-screenshots',
  'test-results',
  'playwright-report',
  'artifacts',
  'tmp/spatial',
  'out',
];

const VISUAL_IMAGE_EXT_RE = /\.(?:png|jpe?g|webp)$/i;
const VISUAL_PROOF_NAME_RE = /(?:^|[-_/])(?:desktop|mobile|phone|before|after|3d[_-]|screenshot|proof|preview|spatial|audit|verify)/i;

function labelForVisualProof(relPath) {
  const base = path.basename(String(relPath || ''), path.extname(String(relPath || '')));
  if (/before/i.test(base)) return '修改前 (Before)';
  if (/after/i.test(base)) return '修改後 (After)';
  if (/desktop/i.test(base)) return '桌面版 (Desktop)';
  if (/mobile|phone/i.test(base)) return '手機版 (Mobile)';
  if (/3d/i.test(base)) return '3D 視角';
  return sanitizeUntrustedText(base || '視覺驗證截圖', 48);
}

function rankVisualProofPath(relPath) {
  const lower = String(relPath || '').toLowerCase();
  if (/(?:^|\/)before\.[a-z]+$/.test(lower)) return 10;
  if (/(?:^|\/)after\.[a-z]+$/.test(lower)) return 11;
  if (/(?:^|\/)desktop\.[a-z]+$/.test(lower)) return 12;
  if (/(?:^|\/)mobile\.[a-z]+$/.test(lower)) return 13;
  if (/before/.test(lower)) return 20;
  if (/after/.test(lower)) return 21;
  if (/desktop/.test(lower)) return 22;
  if (/mobile|phone/.test(lower)) return 23;
  return 30;
}

export function discoverVisualProofs(wtPath, touchedFiles = []) {
  const realRoot = canonicalPath(wtPath);
  const candidates = new Set();
  const skipped = [];
  let scanned = 0;

  const walkDir = (absDir, relPrefix, depth, acceptAnyImage) => {
    if (depth > MAX_VISUAL_SCAN_DEPTH || scanned >= MAX_VISUAL_SCAN_ENTRIES) return;
    let entries;
    try {
      const st = fs.lstatSync(absDir);
      if (!st.isDirectory() || st.isSymbolicLink()) return;
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (scanned >= MAX_VISUAL_SCAN_ENTRIES) break;
      scanned += 1;
      const name = ent.name;
      if (!name) continue;
      if (ent.isSymbolicLink()) {
        if (VISUAL_IMAGE_EXT_RE.test(name)) {
          skipped.push({
            relPath: sanitizeUntrustedText(relPrefix ? `${relPrefix}/${name}` : name, 160),
            reason: 'symlink_blocked',
          });
        }
        continue;
      }
      const nextRel = relPrefix ? `${relPrefix}/${name}` : name;
      const nextAbs = path.join(absDir, name);
      if (ent.isDirectory()) {
        if (VISUAL_SKIP_DIRS.has(name)) continue;
        if (depth === 0 && name.startsWith('.') && name !== '.ade') continue;
        walkDir(nextAbs, nextRel, depth + 1, acceptAnyImage);
      } else if (ent.isFile() && VISUAL_IMAGE_EXT_RE.test(name)) {
        if (acceptAnyImage || VISUAL_PROOF_NAME_RE.test(nextRel)) {
          candidates.add(nextRel);
        }
      }
    }
  };

  // 1. Check any touched/untracked visual proof files first (captures custom test output folders)
  for (const tf of touchedFiles) {
    const rel = String(tf?.path || tf || '')
      .replace(/\\/g, '/')
      .replace(/^\.\/+/, '');
    if (!rel || !VISUAL_IMAGE_EXT_RE.test(rel)) continue;
    if (VISUAL_PROOF_NAME_RE.test(rel)) {
      candidates.add(rel);
    }
  }

  // 2. Check root-level screenshots (e.g. desktop.png, mobile.png, before.png, after.png)
  try {
    const rootEntries = fs.readdirSync(realRoot, { withFileTypes: true });
    for (const ent of rootEntries) {
      if (scanned >= MAX_VISUAL_SCAN_ENTRIES) break;
      scanned += 1;
      if (!VISUAL_IMAGE_EXT_RE.test(ent.name)) continue;
      if (ent.isSymbolicLink()) {
        skipped.push({ relPath: sanitizeUntrustedText(ent.name, 160), reason: 'symlink_blocked' });
        continue;
      }
      if (ent.isFile() && VISUAL_PROOF_NAME_RE.test(ent.name)) {
        candidates.add(ent.name);
      }
    }
  } catch {
    // ignore
  }

  // 3. Check standard screenshot & visual-gate artifact folders inside the worktree
  for (const sub of VISUAL_PRIORITY_DIRS) {
    const absSub = path.join(realRoot, sub);
    if (!fs.existsSync(absSub)) continue;
    // Refuse symlinked parent segments before walking
    let symlinkInPrefix = false;
    let cur = realRoot;
    for (const seg of sub.split('/')) {
      cur = path.join(cur, seg);
      try {
        const st = fs.lstatSync(cur);
        if (st.isSymbolicLink() || !st.isDirectory()) {
          symlinkInPrefix = true;
          break;
        }
      } catch {
        symlinkInPrefix = true;
        break;
      }
    }
    if (symlinkInPrefix) {
      skipped.push({ relPath: sanitizeUntrustedText(sub, 160), reason: 'symlink_blocked' });
      continue;
    }
    walkDir(absSub, sub, 1, true);
  }

  const ordered = Array.from(candidates).sort((a, b) => {
    const ra = rankVisualProofPath(a);
    const rb = rankVisualProofPath(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b);
  });

  const proofs = [];
  let totalBytes = 0;

  for (const rel of ordered) {
    if (proofs.length >= MAX_VISUAL_PROOF_COUNT) break;
    const remaining = VISUAL_PROOF_MAX_TOTAL_BYTES - totalBytes;
    if (remaining < 1024) {
      skipped.push({ relPath: sanitizeUntrustedText(rel, 160), reason: 'total_size_cap_exceeded' });
      continue;
    }
    const res = readSafeVisualProof(realRoot, rel, {
      maxBytes: Math.min(VISUAL_PROOF_MAX_FILE_BYTES, remaining),
    });
    if (!res.ok) {
      skipped.push({ relPath: sanitizeUntrustedText(rel, 160), reason: res.reason });
      continue;
    }
    totalBytes += res.bytes;
    proofs.push({
      relPath: res.relPath,
      name: res.name,
      label: labelForVisualProof(res.relPath),
      mime: res.mime,
      bytes: res.bytes,
      mtimeMs: res.mtimeMs,
      dataUrl: res.dataUrl,
    });
  }

  return { visualProofs: proofs, visualProofSkipped: skipped.slice(0, 10) };
}

function buildChangeSummaryBullets({
  linkedTask,
  commits,
  allTouchedFiles,
  diffStatSummary,
  effectiveVerify,
  verifyFreshForHead,
  pendingChecklistCount,
  visualProofs,
}) {
  const bullets = [];

  // 1. Plain-language goal / commit summary
  if (commits.length > 0) {
    const headMsg = sanitizeUntrustedText(commits[0].message || '', 120);
    bullets.push(
      commits.length === 1
        ? `完成 1 個提交：${headMsg}`
        : `完成 ${commits.length} 個提交，最新為「${headMsg}」（連同另外 ${commits.length - 1} 項改動）`
    );
  } else if (linkedTask?.title) {
    bullets.push(`任務「${sanitizeUntrustedText(linkedTask.title, 100)}」目前為工作樹未提交改動`);
  } else {
    bullets.push(`檢視分支異動（共 ${allTouchedFiles.length} 個受影響檔案）`);
  }

  // 2. Scope & line delta summary
  if (allTouchedFiles.length === 0) {
    bullets.push('暫未偵測到源碼改動檔案');
  } else {
    const sampleNames = allTouchedFiles
      .slice(0, 3)
      .map((f) => path.basename(f.path))
      .join('、');
    const more = allTouchedFiles.length > 3 ? ` 等 ${allTouchedFiles.length} 檔` : '';
    const ins = Number((String(diffStatSummary || '').match(/(\d+)\s+insertions?\(\+\)/) || [])[1]) || 0;
    const del = Number((String(diffStatSummary || '').match(/(\d+)\s+deletions?\(-\)/) || [])[1]) || 0;
    const deltaTxt = ins || del ? `（+${ins} / -${del} 行）` : '';
    bullets.push(`改動範圍：${sampleNames}${more}${deltaTxt}`);
  }

  // 3. Verification & Visual Proof summary
  const proofNote = visualProofs.length > 0 ? `，已附 ${visualProofs.length} 張實機視覺截圖` : '';
  if (verifyFreshForHead && effectiveVerify?.ok) {
    const chkNote = pendingChecklistCount > 0 ? `（尚欠 ${pendingChecklistCount} 項小任務未剔）` : '，所有小任務已清';
    bullets.push(`實測 ${effectiveVerify.cmd} 綠燈通過（${effectiveVerify.durationMs}ms）${chkNote}${proofNote}`);
  } else if (effectiveVerify && !effectiveVerify.ok) {
    bullets.push(`最近實測 ${effectiveVerify.cmd} 失敗（exit ${effectiveVerify.exitCode}），請修正後重跑${proofNote}`);
  } else {
    bullets.push(`尚未對最新 HEAD 執行 Verify 實測${proofNote}`);
  }

  return bullets.slice(0, 3);
}

function receiptsPath(dataDir) {
  return path.join(dataDir, 'verify_receipts.json');
}

function saveVerifyReceipt(dataDir, wtPath, verifyResult) {
  withFileLock(receiptsPath(dataDir), () => {
    const raw = readJsonStrict(receiptsPath(dataDir), { version: 3, receipts: {} });
    const receipts = raw && typeof raw.receipts === 'object' ? raw.receipts : {};
    receipts[normalizeComparePath(wtPath)] = verifyResult;
    const keys = Object.keys(receipts);
    if (keys.length > 100) {
      keys.sort((a, b) => String(receipts[a]?.ranAt || '').localeCompare(String(receipts[b]?.ranAt || '')));
      for (const oldKey of keys.slice(0, keys.length - 100)) {
        delete receipts[oldKey];
      }
    }
    writeJsonAtomic(receiptsPath(dataDir), { version: 3, receipts });
  });
}

function getVerifyReceipt(dataDir, wtPath) {
  try {
    const raw = readJsonStrict(receiptsPath(dataDir), null);
    return raw?.receipts?.[normalizeComparePath(wtPath)] || null;
  } catch {
    return null;
  }
}

export function detectBaseBranch(repoRoot) {
  const sym = safeExec('git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { cwd: repoRoot, timeout: 3000 });
  if (sym.ok && sym.stdout.trim()) {
    return sym.stdout.trim().replace(/^origin\//, '');
  }
  for (const cand of ['main', 'master']) {
    const chk = safeExec('git', ['rev-parse', '--verify', `refs/heads/${cand}`], { cwd: repoRoot, timeout: 3000 });
    if (chk.ok) return cand;
  }
  const cur = safeExec('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: repoRoot, timeout: 3000 });
  return cur.ok && cur.stdout.trim() ? cur.stdout.trim() : 'main';
}

function getFullHeadCommit(dirPath) {
  const res = safeExec('git', ['rev-parse', 'HEAD'], { cwd: dirPath, timeout: 3000 });
  return res.ok ? res.stdout.trim() : '';
}

function resolveBaseRef(repoRoot, baseBranch) {
  const local = safeExec('git', ['rev-parse', '--verify', `refs/heads/${baseBranch}`], { cwd: repoRoot, timeout: 3000 });
  if (local.ok) return baseBranch;
  const remote = safeExec('git', ['rev-parse', '--verify', `refs/remotes/origin/${baseBranch}`], { cwd: repoRoot, timeout: 3000 });
  if (remote.ok) return `origin/${baseBranch}`;
  return '';
}

function computeDirtyDiffHash(dirPath) {
  const st = safeExec('git', ['-c', 'core.quotepath=false', 'status', '--porcelain=v1', '-uall'], {
    cwd: dirPath,
    timeout: 4000,
  });
  const statusLines = st.ok ? st.stdout : '';
  const statusPaths = [];
  for (const raw of statusLines.split(/\r?\n/)) {
    if (raw.length < 4) continue;
    const rest = raw.slice(3);
    for (const part of rest.split(' -> ')) {
      const p = part.replace(/^"|"$/g, '').trim();
      if (p) statusPaths.push(p);
    }
  }
  const sens = scanSensitivePaths(statusPaths);
  const excludes = sens.map((p) => `:(literal,exclude)${p}`);
  const df = safeExec('git', ['diff', '--no-ext-diff', '--no-textconv', '--', '.', ...excludes], {
    cwd: dirPath,
    timeout: 4000,
    maxBuffer: 2 * 1024 * 1024,
  });
  const diffBody = df.ok ? df.stdout.slice(0, 256 * 1024) : '';
  // Include untracked file size/mtime so in-place edits to new files register as real progress
  const untrackedMeta = [];
  for (const raw of statusLines.split(/\r?\n/)) {
    if (!raw.startsWith('?? ')) continue;
    const rel = raw.slice(3).replace(/^"|"$/g, '').trim();
    if (!rel || scanSensitivePaths([rel]).length > 0) continue;
    try {
      const stat = fs.statSync(path.join(dirPath, rel));
      untrackedMeta.push(`${rel}:${stat.size}:${Math.trunc(stat.mtimeMs)}`);
    } catch {
      // ignore vanished temp file
    }
  }
  return shortHash(`${statusLines}\n---\n${diffBody}\n---\n${untrackedMeta.join('\n')}`);
}

export function computeLaneFingerprint(workspace, worktreePath) {
  const repoRoot = assertSafeRepoPath(workspace);
  const { entry } = resolveRegisteredWorktree(repoRoot, worktreePath);
  const wtPath = canonicalPath(entry.path);
  return {
    headCommit: getFullHeadCommit(wtPath),
    dirtyDiffHash: computeDirtyDiffHash(wtPath),
  };
}

function parsePorcelainWorktrees(repoRoot) {
  const res = safeExec('git', ['worktree', 'list', '--porcelain'], { cwd: repoRoot, timeout: 5000 });
  if (!res.ok) return [];
  const items = [];
  let cur = null;

  for (const rawLine of res.stdout.split(/\r?\n/)) {
    const line = rawLine.replace(/\r$/, '');
    if (line.startsWith('worktree ')) {
      if (cur) items.push(cur);
      cur = {
        path: line.slice(9),
        head: '',
        branch: '',
        bare: false,
        detached: false,
        prunable: false,
        prunableReason: '',
      };
    } else if (cur && line.startsWith('HEAD ')) {
      cur.head = line.slice(5, 12).trim();
    } else if (cur && line.startsWith('branch ')) {
      cur.branch = line.slice(7).replace(/^refs\/heads\//, '').trim();
    } else if (cur && line === 'bare') {
      cur.bare = true;
    } else if (cur && line === 'detached') {
      cur.detached = true;
    } else if (cur && line.startsWith('prunable')) {
      cur.prunable = true;
      cur.prunableReason = line.slice(8).trim();
    }
  }
  if (cur) items.push(cur);
  return items;
}

function stripQuotes(p) {
  const t = String(p || '').trim();
  return t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t;
}

function parseGitStatus(dirPath) {
  // Always use -uall so untracked sensitive files inside subdirectories (e.g. secrets/.env) are enumerated,
  // and preserve BOTH oldPath & path on renames so `git mv .env safe.txt` cannot bypass secret scanning!
  const st = safeExec('git', ['-c', 'core.quotepath=false', 'status', '--porcelain=v1', '-uall'], {
    cwd: dirPath,
    timeout: 5000,
  });
  if (!st.ok) return [];
  const files = [];
  for (const line of st.stdout.split(/\r?\n/)) {
    if (!line || line.length < 4) continue;
    const code = line.slice(0, 2).trim() || '??';
    const rawRel = line.slice(3).trim();
    let oldPath = '';
    let newPath = '';
    if (rawRel.includes(' -> ')) {
      const parts = rawRel.split(' -> ');
      oldPath = stripQuotes(parts[0]);
      newPath = stripQuotes(parts[parts.length - 1]);
    } else {
      newPath = stripQuotes(rawRel);
    }
    if (newPath) {
      files.push({ code, path: newPath, oldPath });
    }
  }
  return files;
}

function extractAllStatusPaths(statusFiles) {
  const out = [];
  for (const f of statusFiles) {
    if (f.path) out.push(f.path);
    if (f.oldPath) out.push(f.oldPath);
  }
  return out;
}

function parseAheadBehind(dirPath, baseBranch) {
  if (!baseBranch) return { ahead: 0, behind: 0 };
  const res = safeExec('git', ['rev-list', '--left-right', '--count', `${baseBranch}...HEAD`], {
    cwd: dirPath,
    timeout: 3000,
  });
  if (!res.ok) return { ahead: 0, behind: 0 };
  const parts = res.stdout.trim().split(/\s+/);
  return {
    behind: Number(parts[0]) || 0,
    ahead: Number(parts[1]) || 0,
  };
}

function parseDiffShortstat(dirPath, baseBranch) {
  const args = baseBranch
    ? ['diff', '--no-ext-diff', '--no-textconv', '--shortstat', baseBranch, '--']
    : ['diff', '--no-ext-diff', '--no-textconv', '--shortstat', '--'];
  const res = safeExec('git', args, { cwd: dirPath, timeout: 4000 });
  const text = res.ok ? res.stdout.trim() : '';
  const filesChanged = Number((text.match(/(\d+)\s+files?\s+changed/) || [])[1]) || 0;
  const insertions = Number((text.match(/(\d+)\s+insertions?\(\+\)/) || [])[1]) || 0;
  const deletions = Number((text.match(/(\d+)\s+deletions?\(-\)/) || [])[1]) || 0;
  return { filesChanged, insertions, deletions, summary: text };
}

function resolveRegisteredWorktree(repoRoot, worktreePath) {
  const list = parsePorcelainWorktrees(repoRoot);
  const targetKey = normalizeComparePath(worktreePath);
  const foundIdx = list.findIndex((w) => normalizeComparePath(w.path) === targetKey);
  if (foundIdx === -1) {
    throw new Error(`安全攔截：指定路徑並非此倉庫已註冊嘅 Git Worktree（${worktreePath}）`);
  }
  return {
    entry: list[foundIdx],
    isMain: foundIdx === 0,
    all: list,
  };
}

function isVerifyBoundToLane(verifyObj, wtPath, headFull) {
  if (!verifyObj || verifyObj.ok !== true) return false;
  if (!verifyObj.headCommit || verifyObj.headCommit !== headFull) return false;
  if (!verifyObj.worktreePath) return false;
  return normalizeComparePath(verifyObj.worktreePath) === normalizeComparePath(wtPath);
}

export function listLanes(dataDir, workspace) {
  let repoRoot;
  try {
    repoRoot = assertSafeRepoPath(workspace);
  } catch {
    return { isRepo: false, baseBranch: '', lanes: [], orphanCount: 0 };
  }

  const baseBranch = detectBaseBranch(repoRoot);
  const raw = parsePorcelainWorktrees(repoRoot);
  let orphanCount = 0;

  const lanes = raw.map((w, idx) => {
    const isMain = idx === 0;
    const missingDir = !fs.existsSync(w.path);
    const prunable = Boolean(w.prunable || missingDir);
    if (prunable) orphanCount += 1;

    const dirtyFiles = !prunable ? parseGitStatus(w.path) : [];
    const ab = !prunable && w.branch && w.branch !== baseBranch ? parseAheadBehind(w.path, baseBranch) : { ahead: 0, behind: 0 };
    const diffStat = !prunable ? parseDiffShortstat(w.path, isMain ? '' : baseBranch) : { filesChanged: 0, insertions: 0, deletions: 0, summary: '' };
    const sensitiveHits = scanSensitivePaths(extractAllStatusPaths(dirtyFiles));
    const linkedTask = findTaskForLane(dataDir, repoRoot, w.path, w.branch);

    return {
      path: canonicalPath(w.path),
      name: isMain ? '主工作樹（Main）' : path.basename(w.path),
      isMain,
      branch: w.branch || (w.detached ? '(detached)' : ''),
      head: w.head,
      prunable,
      missingDir,
      dirtyCount: dirtyFiles.length,
      dirtyFiles: dirtyFiles.slice(0, 25),
      ahead: ab.ahead,
      behind: ab.behind,
      diffStat,
      sensitiveHits,
      linkedTask: linkedTask
        ? {
            id: linkedTask.id,
            title: linkedTask.title,
            botRole: linkedTask.botRole || '',
            controlState: linkedTask.controlState || 'active',
            pauseReason: linkedTask.pauseReason || '',
            status: linkedTask.status,
            retryCount: linkedTask.retryCount,
            maxRetries: linkedTask.maxRetries,
            checklistTotal: (linkedTask.checklist || []).length,
            checklistDone: (linkedTask.checklist || []).filter((c) => c.done).length,
            lastVerifyOk: linkedTask.lastVerify ? linkedTask.lastVerify.ok : null,
            reviewVerdict: linkedTask.lastReview?.verdict || '',
            prUrl: linkedTask.prUrl || '',
            conversationId: linkedTask.conversationId || '',
          }
        : null,
    };
  });

  return { isRepo: true, repoRoot, baseBranch, lanes, orphanCount };
}

export function createLane(dataDir, workspace, opts = {}) {
  const repoRoot = assertSafeRepoPath(workspace);
  const bus = getWorkspaceBus(dataDir, repoRoot);
  if (bus?.mainGoal?.bossPaused && !opts.allowWhilePaused) {
    throw new Error('老細已啟動全域緊急煞停，暫停開立新泳道；請先解除全域煞停');
  }

  const slug = assertSafeSlug(opts.slug);
  const baseBranch = opts.baseBranch ? assertSafeBranchName(opts.baseBranch, { forbidProtected: false }) : detectBaseBranch(repoRoot);
  const branch = assertSafeBranchName(opts.branchName || `ade/${slug}`, { forbidProtected: true });

  if (opts.ownedFiles && opts.ownedFiles.length > 0 && !opts.allowOverlap) {
    const conflict = checkOwnershipConflicts(dataDir, repoRoot, opts.ownedFiles, opts.taskId || null);
    if (conflict.hasConflict) {
      const msg = conflict.conflicts.map((c) => `${c.taskId}「${c.title}」（${c.overlappingPaths.join(', ')}）`).join('；');
      throw new Error(`檔案所有權衝突（Disjoint Ownership 攔截）：${msg}`);
    }
  }

  const rawBaseWorktreeDir = path.join(dataDir, 'worktrees', repoSlugForPath(repoRoot));
  fs.mkdirSync(rawBaseWorktreeDir, { recursive: true, mode: 0o700 });
  const baseWorktreeDir = fs.realpathSync(rawBaseWorktreeDir);
  const lanePath = path.join(baseWorktreeDir, slug);
  if (!isWithinDir(baseWorktreeDir, lanePath)) {
    throw new Error('安全攔截：泳道目標路徑越界');
  }
  if (fs.existsSync(lanePath)) {
    throw new Error(`泳道目錄已存在：${lanePath}`);
  }

  const branchExists = safeExec('git', ['rev-parse', '--verify', `refs/heads/${branch}`], {
    cwd: repoRoot,
    timeout: 3000,
  }).ok;

  let createdBranch = false;
  let addRes;
  if (branchExists) {
    if (!opts.reuseBranch) {
      throw new Error(`分支「${branch}」已存在，請改用新名稱或開啟 reuseBranch`);
    }
    addRes = safeExec('git', ['worktree', 'add', lanePath, branch], { cwd: repoRoot, timeout: 25000 });
  } else {
    createdBranch = true;
    addRes = safeExec('git', ['worktree', 'add', '-b', branch, lanePath, baseBranch], { cwd: repoRoot, timeout: 25000 });
  }

  if (!addRes.ok) {
    throw new Error(`建立 Worktree 失敗：${sanitizeUntrustedText(addRes.stderr || addRes.stdout, 500)}`);
  }

  const finalLanePath = canonicalPath(lanePath);

  // Optional macOS APFS CoW dependency pre-warming (uses lstatSync on BOTH src and dst to refuse symlinks)
  let depPrewarm = { mode: 'skipped', detail: '未啟用或無需預熱' };
  if (opts.copyDeps !== false) {
    const srcNm = path.join(repoRoot, 'node_modules');
    const dstNm = path.join(lanePath, 'node_modules');
    let srcIsRealDir = false;
    let dstExistsAny = false;
    try {
      srcIsRealDir = fs.lstatSync(srcNm).isDirectory();
    } catch {
      srcIsRealDir = false;
    }
    try {
      fs.lstatSync(dstNm);
      dstExistsAny = true;
    } catch {
      dstExistsAny = false;
    }
    if (srcIsRealDir && !dstExistsAny) {
      if (process.platform === 'darwin') {
        const cpRes = safeExec('cp', ['-cR', srcNm, dstNm], { timeout: 10000 });
        if (cpRes.ok) {
          depPrewarm = { mode: 'apfs-cow', detail: '已透過 macOS APFS 寫時複製（CoW）零成本預熱 node_modules' };
        } else {
          try {
            if (fs.existsSync(dstNm)) fs.rmSync(dstNm, { recursive: true, force: true });
          } catch {
            // ignore
          }
          depPrewarm = { mode: 'skipped', detail: 'APFS CoW 不可用，已略過以維持隔離安全' };
        }
      } else {
        depPrewarm = { mode: 'skipped', detail: '非 macOS 環境請於泳道或 Docker Named Volume 安裝依賴' };
      }
    }
  }

  let linkedTask = null;
  try {
    if (opts.taskId) {
      linkedTask = upsertTask(dataDir, {
        id: opts.taskId,
        workspace: repoRoot,
        branch,
        worktreePath: finalLanePath,
        baseBranch,
        ownedFiles: opts.ownedFiles,
        checklist: opts.checklist,
        allowOverlap: Boolean(opts.allowOverlap),
        bossOverride: Boolean(opts.bossOverride),
      }).task;
    } else if (opts.createTask) {
      linkedTask = upsertTask(dataDir, {
        workspace: repoRoot,
        title: opts.taskTitle || `泳道任務：${slug}`,
        botRole: opts.botRole || 'coder',
        botModel: opts.botModel,
        source: opts.source || 'manual',
        issueNumber: opts.issueNumber,
        branch,
        worktreePath: finalLanePath,
        baseBranch,
        ownedFiles: opts.ownedFiles || [],
        checklist: opts.checklist,
        useDefaultChecklist: opts.useDefaultChecklist,
        parentTaskId: opts.parentTaskId,
        handoffId: opts.handoffId,
        allowOverlap: Boolean(opts.allowOverlap),
        bossOverride: Boolean(opts.bossOverride),
      }).task;
    }
  } catch (err) {
    safeExec('git', ['worktree', 'remove', '--force', finalLanePath], { cwd: repoRoot, timeout: 15000 });
    if (createdBranch) {
      safeExec('git', ['branch', '-D', '--', branch], { cwd: repoRoot, timeout: 5000 });
    }
    safeExec('git', ['worktree', 'prune'], { cwd: repoRoot, timeout: 5000 });
    throw err;
  }

  return {
    ok: true,
    lane: {
      slug,
      path: finalLanePath,
      branch,
      baseBranch,
      depPrewarm,
    },
    linkedTask,
  };
}

export function detectVerifyCandidates(worktreePath) {
  const candidates = [];
  const pkg = readJsonSafe(path.join(worktreePath, 'package.json'), null);
  const scripts = pkg?.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};

  if (scripts.verify) candidates.push({ id: 'npm-verify', label: 'npm run verify', cmd: 'npm run verify' });
  if (scripts.test) candidates.push({ id: 'npm-test', label: 'npm test', cmd: 'npm test' });
  if (scripts.typecheck) candidates.push({ id: 'npm-typecheck', label: 'npm run typecheck', cmd: 'npm run typecheck' });
  if (scripts.lint) candidates.push({ id: 'npm-lint', label: 'npm run lint', cmd: 'npm run lint' });
  if (scripts.build) candidates.push({ id: 'npm-build', label: 'npm run build', cmd: 'npm run build' });

  const hasPytest =
    fs.existsSync(path.join(worktreePath, 'pytest.ini')) ||
    fs.existsSync(path.join(worktreePath, 'pyproject.toml')) ||
    fs.existsSync(path.join(worktreePath, 'tests'));
  if (hasPytest) {
    candidates.push({ id: 'pytest', label: 'python3 -m pytest -q', cmd: 'python3 -m pytest -q' });
  }

  candidates.push({
    id: 'git-check',
    label: '快速靜態與語法檢查（git diff --check + JSON/JS/PY）',
    cmd: 'git-check',
  });
  return candidates;
}

export function inspectLaneReview(dataDir, workspace, worktreePath, opts = {}) {
  const repoRoot = assertSafeRepoPath(workspace);
  const { entry, isMain } = resolveRegisteredWorktree(repoRoot, worktreePath);
  const wtPath = canonicalPath(entry.path);
  if (!fs.existsSync(wtPath)) {
    throw new Error(`Worktree 目錄已遺失（孤兒狀態）：${wtPath}`);
  }

  const baseBranch = opts.baseBranch
    ? assertSafeBranchName(opts.baseBranch, { forbidProtected: false })
    : detectBaseBranch(repoRoot);
  const baseRef = !isMain ? resolveBaseRef(repoRoot, baseBranch) : baseBranch;
  const headFull = getFullHeadCommit(wtPath);
  const statusFiles = parseGitStatus(wtPath);

  // Use --no-renames so `git mv secrets/.env safe.txt` ALWAYS surfaces BOTH old & new paths!
  const committedRaw = !isMain && baseRef
    ? safeExec('git', ['-c', 'core.quotepath=false', 'diff', '--no-renames', '--name-status', `${baseRef}...HEAD`, '--'], {
        cwd: wtPath,
        timeout: 6000,
      })
    : { ok: false, stdout: '' };

  const committedFiles = [];
  if (committedRaw.ok) {
    for (const line of committedRaw.stdout.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const parts = line.split('\t');
      const status = parts[0] || 'M';
      const rel = stripQuotes(parts[parts.length - 1] || '');
      if (rel) committedFiles.push({ status, path: rel });
    }
  }

  // Also scan ALL commit history in branch (`base..HEAD`) to catch commit-then-delete secrets
  const historyFiles = [];
  if (!isMain && baseRef) {
    const histRaw = safeExec(
      'git',
      ['-c', 'core.quotepath=false', 'log', '--no-renames', '--format=', '--name-only', `${baseRef}..HEAD`, '--'],
      { cwd: wtPath, timeout: 6000 }
    );
    if (histRaw.ok) {
      for (const line of histRaw.stdout.split(/\r?\n/)) {
        const rel = stripQuotes(line);
        if (rel) historyFiles.push(rel);
      }
    }
  }

  const touchedMap = new Map();
  const safeFileUriFor = (abs) => {
    try {
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return '';
      if (!isWithinDir(wtPath, abs)) return '';
      return toFileUri(fs.realpathSync(abs));
    } catch {
      return '';
    }
  };
  for (const f of committedFiles) {
    const abs = path.join(wtPath, f.path);
    const fileUri = safeFileUriFor(abs);
    touchedMap.set(f.path, {
      path: f.path,
      status: f.status,
      source: 'committed',
      exists: Boolean(fileUri),
      fileUri,
    });
  }
  for (const f of statusFiles) {
    const abs = path.join(wtPath, f.path);
    const fileUri = safeFileUriFor(abs);
    const prev = touchedMap.get(f.path);
    touchedMap.set(f.path, {
      path: f.path,
      status: f.code,
      source: prev ? 'committed+dirty' : 'dirty',
      exists: Boolean(fileUri),
      fileUri,
    });
    if (f.oldPath && !touchedMap.has(f.oldPath)) {
      touchedMap.set(f.oldPath, {
        path: f.oldPath,
        status: 'R(old)',
        source: 'dirty',
        exists: false,
        fileUri: '',
      });
    }
  }
  const allTouchedFiles = Array.from(touchedMap.values());

  const commitsRes = !isMain
    ? baseRef
      ? safeExec('git', ['log', '--oneline', `${baseRef}..HEAD`, '-n', '25'], { cwd: wtPath, timeout: 4000 })
      : { ok: false, stdout: '' }
    : safeExec('git', ['log', '--oneline', '-n', '10'], { cwd: wtPath, timeout: 4000 });
  const commits = commitsRes.ok
    ? commitsRes.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((ln) => {
          const sp = ln.indexOf(' ');
          return {
            hash: ln.slice(0, sp),
            message: sanitizeUntrustedText(ln.slice(sp + 1), 240),
          };
        })
    : [];

  const allSecretCandidates = [
    ...allTouchedFiles.map((f) => f.path),
    ...extractAllStatusPaths(statusFiles),
    ...historyFiles,
  ];
  const sensitiveHits = scanSensitivePaths(allSecretCandidates);

  // Exclude sensitive files (using literal magic so *?[] cannot bypass!) + noisy lockfiles,
  // and disable ext-diff/textconv drivers to prevent malicious repo code execution.
  const sensitiveDerivedPaths = new Set();
  for (const f of statusFiles) {
    if (f.oldPath && scanSensitivePaths([f.oldPath]).length > 0 && f.path) {
      sensitiveDerivedPaths.add(f.path);
    }
  }
  if (!isMain && baseRef && sensitiveHits.length > 0) {
    // Also detect committed renames/copies (`git mv secrets/.env src/safe.txt && git commit`)
    // across both branch diff and full commit history so plaintext secrets NEVER leak in diffPatch!
    const renameSources = [
      safeExec(
        'git',
        ['-c', 'core.quotepath=false', 'diff', '-M', '-C', '--no-ext-diff', '--no-textconv', '--name-status', `${baseRef}...HEAD`, '--'],
        { cwd: wtPath, timeout: 6000 }
      ),
      safeExec(
        'git',
        ['-c', 'core.quotepath=false', 'log', '-M', '-C', '--no-ext-diff', '--no-textconv', '--format=', '--name-status', `${baseRef}..HEAD`, '--'],
        { cwd: wtPath, timeout: 6000 }
      ),
    ];
    for (const res of renameSources) {
      if (!res.ok) continue;
      for (const line of res.stdout.split(/\r?\n/)) {
        if (!line.trim()) continue;
        const parts = line.split('\t');
        const code = parts[0] || '';
        if ((code.startsWith('R') || code.startsWith('C')) && parts.length >= 3) {
          const oldP = stripQuotes(parts[1]);
          const newP = stripQuotes(parts[2]);
          if (oldP && newP && scanSensitivePaths([oldP]).length > 0) {
            sensitiveDerivedPaths.add(newP);
          }
        }
      }
    }
  }

  const excludeSpecs = [
    ...sensitiveHits.map((p) => `:(literal,exclude)${p}`),
    ...Array.from(sensitiveDerivedPaths)
      .filter((p) => !sensitiveHits.includes(p))
      .map((p) => `:(literal,exclude)${p}`),
    ':(literal,exclude)package-lock.json',
    ':(literal,exclude)pnpm-lock.yaml',
    ':(literal,exclude)yarn.lock',
  ];

  const diffStatArgs = isMain
    ? ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--stat', '--', '.', ...excludeSpecs]
    : ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--stat', baseRef || baseBranch, '--', '.', ...excludeSpecs];
  const diffPatchArgs = isMain
    ? ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--no-color', '--', '.', ...excludeSpecs]
    : ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--no-color', baseRef || baseBranch, '--', '.', ...excludeSpecs];

  const diffStatRes = isMain || baseRef ? safeExec('git', diffStatArgs, { cwd: wtPath, timeout: 6000 }) : { ok: false, stdout: '' };
  const diffPatchRes = isMain || baseRef
    ? safeExec('git', diffPatchArgs, {
        cwd: wtPath,
        timeout: 8000,
        maxBuffer: 8 * 1024 * 1024,
      })
    : { ok: false, stdout: '' };

  const rawPatch = diffPatchRes.ok ? diffPatchRes.stdout : '';
  const diffTruncated = Buffer.byteLength(rawPatch, 'utf8') > MAX_DIFF_BYTES;
  const redactedBanner =
    sensitiveHits.length > 0
      ? `[安全遮罩] 已自 Diff 預覽中自動排除敏感檔案：${sensitiveHits.join(', ')}\n\n`
      : '';
  const diffPatch = `${redactedBanner}${sanitizeUntrustedText(rawPatch, MAX_DIFF_BYTES)}`;

  const linkedTask = findTaskForLane(dataDir, repoRoot, wtPath, entry.branch);
  const laneReceipt = getVerifyReceipt(dataDir, wtPath);
  const effectiveVerify = linkedTask ? linkedTask.lastVerify || null : laneReceipt || null;
  const verifyFreshForHead = Boolean(
    isVerifyBoundToLane(effectiveVerify, wtPath, headFull) && statusFiles.length === 0
  );

  const ownershipViolations = linkedTask
    ? checkOwnershipViolations(linkedTask.ownedFiles, allTouchedFiles.map((f) => f.path))
    : [];
  const pendingChecklist = linkedTask ? getIncompleteChecklist(linkedTask) : [];
  const verifyCandidates = detectVerifyCandidates(wtPath);
  const bus = getWorkspaceBus(dataDir, repoRoot);

  const blockers = [];
  if (bus?.mainGoal?.bossPaused) blockers.push('老細已啟動全域緊急煞停，請先解除');
  if (linkedTask && linkedTask.controlState !== 'active') blockers.push(`Bot 目前處於「${linkedTask.controlState}」狀態`);
  if (isMain) blockers.push('主工作樹（main）不可直接開 Draft PR，請先建立獨立泳道');
  if (!isMain && !baseRef) blockers.push(`找不到基礎分支（${baseBranch} 或 origin/${baseBranch}），已阻截秘密與歷史掃描缺漏`);
  if (sensitiveHits.length > 0) blockers.push(`偵測到敏感檔案（含更名／歷史）：${sensitiveHits.join(', ')}`);
  if (statusFiles.length > 0) blockers.push(`尚有 ${statusFiles.length} 個未提交改動，請先提交再推送 PR`);
  if (!isMain && commits.length === 0) blockers.push(`分支相較 ${baseBranch} 尚無新提交`);
  if (ownershipViolations.length > 0) blockers.push(`發現 ${ownershipViolations.length} 個越界修改檔案`);
  if (pendingChecklist.length > 0) blockers.push(`尚有 ${pendingChecklist.length} 項小任務未完成，唔准收工`);
  if (linkedTask && !['verified', 'blind_reviewed'].includes(linkedTask.status)) {
    blockers.push(`任務狀態為「${linkedTask.status}」（必須處於 verified 或 blind_reviewed 先可開 Draft PR）`);
  }
  if (!verifyFreshForHead) {
    blockers.push(
      effectiveVerify?.ok
        ? '現有 Verify 證據與目前泳道／HEAD 未同步，請對目前 HEAD 重跑 Verify'
        : '尚未對目前提交通過確定性 Verify 實測'
    );
  }

  const { visualProofs, visualProofSkipped } = discoverVisualProofs(wtPath, allTouchedFiles);
  const shortstatSummary = parseDiffShortstat(wtPath, isMain ? '' : baseBranch).summary;
  const changeSummary = buildChangeSummaryBullets({
    linkedTask,
    commits,
    allTouchedFiles,
    diffStatSummary: shortstatSummary,
    effectiveVerify,
    verifyFreshForHead,
    pendingChecklistCount: pendingChecklist.length,
    visualProofs,
  });

  return {
    ok: true,
    workspace: repoRoot,
    worktreePath: wtPath,
    isMain,
    branch: entry.branch || '(detached)',
    head: entry.head,
    headFull,
    baseBranch,
    commits,
    statusFiles,
    committedFiles,
    allTouchedFiles,
    diffStat: sanitizeUntrustedText(diffStatRes.ok ? diffStatRes.stdout.trim() : '', 4000),
    diffPatch,
    diffTruncated,
    sensitiveHits,
    ownershipViolations,
    pendingChecklistCount: pendingChecklist.length,
    linkedTask,
    effectiveVerify,
    verifyFreshForHead,
    verifyCandidates,
    visualProofs,
    visualProofSkipped,
    changeSummary,
    prReadiness: {
      ready: blockers.length === 0,
      blockers,
    },
  };
}

function runBuiltInGitCheck(wtPath, baseBranch, isMain, headFull) {
  const started = Date.now();
  const logs = [];
  let ok = true;

  const baseRef = !isMain ? resolveBaseRef(wtPath, baseBranch) : baseBranch;
  const statusEntries = parseGitStatus(wtPath);
  const dirty = extractAllStatusPaths(statusEntries);
  const committed = !isMain && baseRef
    ? safeExec('git', ['-c', 'core.quotepath=false', 'diff', '--no-renames', '--name-only', `${baseRef}...HEAD`, '--'], {
        cwd: wtPath,
        timeout: 4000,
      })
        .stdout.split(/\r?\n/)
        .filter(Boolean)
    : [];
  const changed = Array.from(new Set([...dirty, ...committed]));
  const sensHits = scanSensitivePaths(changed);
  const sensExcludes = new Set(sensHits);
  for (const f of statusEntries) {
    if (f.oldPath && scanSensitivePaths([f.oldPath]).length > 0 && f.path) sensExcludes.add(f.path);
  }
  const chkExcludes = Array.from(sensExcludes).map((p) => `:(literal,exclude)${p}`);

  const chk = safeExec(
    'git',
    isMain || !baseRef
      ? ['diff', '--no-ext-diff', '--no-textconv', '--check', '--', '.', ...chkExcludes]
      : ['diff', '--no-ext-diff', '--no-textconv', '--check', baseRef, '--', '.', ...chkExcludes],
    { cwd: wtPath, timeout: 10000 }
  );
  if (!chk.ok) {
    ok = false;
    logs.push(`[FAIL] git diff --check:\n${chk.stdout}\n${chk.stderr}`);
  } else {
    logs.push('[OK] git diff --check（無衝突標記或尾端空白問題）');
  }
  const py = resolvePython();

  let checkedCount = 0;
  for (const rel of changed) {
    if (scanSensitivePaths([rel]).length > 0) continue;
    const abs = path.join(wtPath, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
    if (!isWithinDir(wtPath, abs)) continue;
    const ext = path.extname(rel).toLowerCase();
    if (ext === '.json') {
      checkedCount += 1;
      try {
        JSON.parse(fs.readFileSync(abs, 'utf8'));
        logs.push(`[OK] JSON 語法：${rel}`);
      } catch (err) {
        ok = false;
        logs.push(`[FAIL] JSON 語法：${rel} -> ${err.message}`);
      }
    } else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      checkedCount += 1;
      const nodeRes = safeExec(process.execPath, ['--check', abs], { cwd: wtPath, timeout: 6000 });
      if (nodeRes.ok) {
        logs.push(`[OK] Node 語法：${rel}`);
      } else {
        ok = false;
        logs.push(`[FAIL] Node 語法：${rel}\n${nodeRes.stderr}`);
      }
    } else if (ext === '.py') {
      checkedCount += 1;
      const pyRes = safeExec(
        py.cmd,
        [...py.prefix, '-B', '-c', 'import ast,sys; ast.parse(open(sys.argv[1],"rb").read(), sys.argv[1])', abs],
        { cwd: wtPath, timeout: 8000 }
      );
      if (pyRes.ok) {
        logs.push(`[OK] Python 語法：${rel}`);
      } else {
        ok = false;
        logs.push(`[FAIL] Python 語法：${rel}\n${pyRes.stderr}`);
      }
    }
  }

  if (checkedCount === 0) {
    logs.push('[INFO] 無異動 .json/.js/.mjs/.py 檔需額外語法檢查');
  }

  return {
    ok,
    preset: 'git-check',
    cmd: 'git diff --check + changed-file syntax audit',
    exitCode: ok ? 0 : 1,
    durationMs: Date.now() - started,
    headCommit: headFull,
    worktreePath: wtPath,
    ranAt: new Date().toISOString(),
    outputTail: sanitizeUntrustedText(logs.join('\n'), MAX_VERIFY_OUTPUT_CHARS),
  };
}

export async function runLaneVerify(dataDir, workspace, worktreePath, opts = {}) {
  const repoRoot = assertSafeRepoPath(workspace);
  const { entry, isMain } = resolveRegisteredWorktree(repoRoot, worktreePath);
  const wtPath = canonicalPath(entry.path);
  if (!fs.existsSync(wtPath)) {
    throw new Error(`Worktree 目錄不存在：${wtPath}`);
  }

  const bus = getWorkspaceBus(dataDir, repoRoot);
  if (bus?.mainGoal?.bossPaused) {
    throw new Error('全域煞停生效中（Boss Emergency Stop），請先解除後再跑 Verify');
  }

  // Strictly bind taskId to THIS exact workspace & worktree (prevents cross-repo/cross-lane verify forgery!)
  const laneTask = findTaskForLane(dataDir, repoRoot, wtPath, entry.branch);
  let targetTask = laneTask;
  if (opts.taskId) {
    const requestedTask = getTask(dataDir, opts.taskId);
    if (!requestedTask) throw new Error(`搵唔到指定任務：${opts.taskId}`);
    if (TERMINAL_STATUSES.has(requestedTask.status)) {
      throw new Error(`安全攔截：任務 ${requestedTask.id} 已終結（${requestedTask.status}），禁止重跑 Verify`);
    }
    if (normalizeComparePath(requestedTask.workspace) !== normalizeComparePath(repoRoot)) {
      throw new Error(`安全攔截：任務 ${requestedTask.id} 不屬於目標倉庫，拒絕跨倉寫入 Verify 結果`);
    }
    if (!requestedTask.worktreePath || normalizeComparePath(requestedTask.worktreePath) !== normalizeComparePath(wtPath)) {
      throw new Error(`安全攔截：任務 ${requestedTask.id} 未綁定於此泳道，拒絕跨泳道寫入 Verify 結果`);
    }
    if (laneTask && laneTask.id !== requestedTask.id) {
      throw new Error(`安全攔截：此泳道已綁定任務 ${laneTask.id}，禁止以 ${requestedTask.id} 覆蓋`);
    }
    targetTask = requestedTask;
  }

  if (targetTask) {
    assertTaskControllable(dataDir, targetTask);
    assertNotBreakerTripped(targetTask);
  }

  const baseBranch = detectBaseBranch(repoRoot);
  const headFull = getFullHeadCommit(wtPath);
  const dirtyDiffHash = computeDirtyDiffHash(wtPath);
  const candidates = detectVerifyCandidates(wtPath);
  const requested = String(opts.preset || 'auto').trim();
  const chosenId = requested === 'auto' ? candidates[0]?.id || 'git-check' : requested;

  const py = resolvePython();
  const ALLOWLIST = {
    'npm-verify': { ...resolveNpmInvocation(['run', 'verify']), display: 'npm run verify' },
    'npm-test': { ...resolveNpmInvocation(['test']), display: 'npm test' },
    'npm-typecheck': { ...resolveNpmInvocation(['run', 'typecheck']), display: 'npm run typecheck' },
    'npm-lint': { ...resolveNpmInvocation(['run', 'lint']), display: 'npm run lint' },
    'npm-build': { ...resolveNpmInvocation(['run', 'build']), display: 'npm run build' },
    pytest: { cmd: py.cmd, args: [...py.prefix, '-m', 'pytest', '-q'], display: 'python3 -m pytest -q' },
    'git-check': null,
  };

  if (!(chosenId in ALLOWLIST)) {
    throw new Error(`安全攔截：Verify 預設「${chosenId}」不在允許白名單內（禁止執行任意指令）`);
  }

  let verifyResult;
  if (chosenId === 'git-check') {
    verifyResult = runBuiltInGitCheck(wtPath, baseBranch, isMain, headFull);
  } else {
    const spec = ALLOWLIST[chosenId];
    const started = Date.now();
    const res = await safeExecAsync(spec.cmd, spec.args, { cwd: wtPath, timeout: 120000 });
    const combined = `${res.stdout}\n${res.stderr}`.trim();
    const tail = combined.length > MAX_VERIFY_OUTPUT_CHARS ? combined.slice(-MAX_VERIFY_OUTPUT_CHARS) : combined;
    verifyResult = {
      ok: res.ok && res.status === 0,
      preset: chosenId,
      cmd: spec.display,
      exitCode: res.status,
      timedOut: Boolean(res.timedOut),
      durationMs: Date.now() - started,
      headCommit: headFull,
      worktreePath: wtPath,
      ranAt: new Date().toISOString(),
      outputTail: sanitizeUntrustedText(tail || (res.ok ? '(無輸出，exit 0)' : '(無輸出)'), MAX_VERIFY_OUTPUT_CHARS),
    };
  }

  saveVerifyReceipt(dataDir, wtPath, verifyResult);
  let updatedTask = targetTask ? recordVerifyResult(dataDir, targetTask.id, verifyResult, { dirtyDiffHash }) : null;
  const blockedByChecklist = Boolean(updatedTask?._meta?.blockedByChecklist);
  const autoPaused = Boolean(updatedTask?._meta?.autoPaused);
  const pendingChecklistCount = updatedTask?._meta?.pendingChecklistCount || 0;

  // Opt-in Autopilot Auto-Relay: re-read fresh workspace bus AFTER async verify to prevent TOCTOU,
  // block main worktree relays, and atomically claim (headCommit, nextRole) under ledger lock.
  let autoRelay = null;
  const freshBus = getWorkspaceBus(dataDir, repoRoot);
  const cleanWorkingTree = parseGitStatus(wtPath).length === 0;
  const verifyHeadBound = Boolean(
    verifyResult.ok && headFull && verifyResult.headCommit === headFull && cleanWorkingTree
  );
  const autopilotSuppressedReady = Boolean(
    freshBus?.autopilot?.enabled && updatedTask && RELAYABLE_AUTOPILOT_ROLES.has(updatedTask.botRole)
  );
  if (
    !isMain &&
    freshBus?.autopilot?.enabled &&
    !freshBus?.mainGoal?.bossPaused &&
    verifyHeadBound &&
    updatedTask &&
    updatedTask.status === 'verified' &&
    updatedTask.controlState === 'active' &&
    !blockedByChecklist &&
    RELAYABLE_AUTOPILOT_ROLES.has(updatedTask.botRole)
  ) {
    const nextRole = resolveAutopilotNextRole(updatedTask.botRole, freshBus.autopilot.relayTarget);
    if (nextRole) {
      const claim = claimAutoRelayDispatch(dataDir, updatedTask.id, { headCommit: headFull, toRole: nextRole });
      if (claim.claimed) {
        try {
          const relayBaseRef = resolveBaseRef(repoRoot, baseBranch);
          const committedRes = relayBaseRef
            ? safeExec(
                'git',
                ['-c', 'core.quotepath=false', 'diff', '--no-renames', '--name-only', `${relayBaseRef}...HEAD`, '--'],
                { cwd: wtPath, timeout: 4000 }
              )
            : { ok: false, stdout: '' };
          const committedPaths = committedRes.ok
            ? committedRes.stdout
                .split(/\r?\n/)
                .map((s) => stripQuotes(s))
                .filter(Boolean)
            : [];
          const safeChangedFiles = committedPaths
            .filter((f) => scanSensitivePaths([f]).length === 0)
            .slice(0, 8);
          const nextRoleInfo = BOT_ROLE_MAP[nextRole] || BOT_ROLE_MAP.redteam;
          const headShort = headFull.slice(0, 7);
          const hRes = publishHandoff(dataDir, repoRoot, {
            fromTaskId: updatedTask.id,
            fromRole: updatedTask.botRole,
            toRole: nextRole,
            summary: `HEAD ${headShort} 實測 ${verifyResult.cmd} 綠燈且小任務全清，自動接力「${sanitizeUntrustedText(updatedTask.title, 70)}」。`,
            changedFiles: safeChangedFiles,
            verifyRef: `${verifyResult.cmd} exit 0 (${headShort})`,
            nextAction:
              nextRole === 'qa'
                ? '補驗邊界／回歸測試；如有缺陷回報 REJECT 退回修正'
                : '唯讀盲審真實 git diff 與安全邊界；通過輸出 APPROVE，有缺陷回報 REJECT',
          });

          const relayTask = upsertTask(dataDir, {
            workspace: repoRoot,
            title: `${nextRoleInfo.shortName}接力：${updatedTask.title}`,
            botRole: nextRole,
            botModel: nextRoleInfo.modelRoute || nextRoleInfo.fallbackModel || nextRoleInfo.tier,
            source: 'handoff',
            worktreePath: '',
            reviewTargetLane: wtPath,
            branch: entry.branch || '',
            parentTaskId: updatedTask.id,
            handoffId: hRes.handoff.id,
            _systemRelay: true,
          }).task;

          const latestBus = getWorkspaceBus(dataDir, repoRoot);
          let relayPlaybook = '';
          let relayLessons = [];
          try {
            const mem = listBotLessons(dataDir, nextRole);
            relayPlaybook = mem.playbook || '';
            relayLessons = mem.lessons || [];
          } catch {
            // non-fatal
          }
          const compiledPrompt = compileBotPrompt({
            role: nextRole,
            mission: relayTask.title,
            mainGoal: latestBus.mainGoal,
            task: relayTask,
            workspace: repoRoot,
            worktreePath: wtPath,
            branch: entry.branch || '',
            sharedDigest: latestBus.repoDigest,
            incomingHandoff: hRes.handoff,
            botPlaybook: relayPlaybook,
            botLessons: relayLessons,
          });

          const stamped = recordAutoRelayDispatch(dataDir, updatedTask.id, {
            headCommit: headFull,
            toRole: nextRole,
            relayTaskId: relayTask.id,
          });
          if (stamped) updatedTask = stamped;
          try {
            recordAutopilotEvent(dataDir, repoRoot, 'relay');
          } catch {
            // non-fatal
          }

          autoRelay = {
            triggered: true,
            fromRole: updatedTask.botRole,
            toRole: nextRole,
            headCommit: headFull,
            handoff: hRes.handoff,
            relayTask,
            compiledPrompt,
            loopCount: updatedTask.autoRelay?.loopCount || 0,
            maxAutoLoops: latestBus.autopilot.maxAutoLoops || 2,
          };
        } catch (err) {
          releaseAutoRelayClaim(dataDir, updatedTask.id, { headCommit: headFull, toRole: nextRole });
          throw err;
        }
      }
    }
  }

  return {
    ok: true,
    isMain,
    verifyHeadBound,
    autopilotSuppressedReady,
    verifyResult,
    updatedTask,
    blockedByChecklist,
    autoPaused,
    pendingChecklistCount,
    autoRelay,
  };
}

export function createLaneDraftPr(dataDir, workspace, worktreePath, opts = {}) {
  const repoRoot = assertSafeRepoPath(workspace);
  const bus = getWorkspaceBus(dataDir, repoRoot);
  if (bus?.mainGoal?.bossPaused) {
    throw new Error('全域煞停生效中（Boss Emergency Stop），請先解除後再開 Draft PR');
  }

  const targetBase = opts.baseBranch
    ? assertSafeBranchName(opts.baseBranch, { forbidProtected: false })
    : detectBaseBranch(repoRoot);

  const review = inspectLaneReview(dataDir, repoRoot, worktreePath, { baseBranch: targetBase });

  if (review.isMain) {
    throw new Error('安全攔截：禁止從主分支工作樹直接建立 PR');
  }
  assertSafeBranchName(review.branch, { forbidProtected: true });

  if (review.sensitiveHits.length > 0) {
    throw new Error(`安全攔截（Secret Drift）：偵測到敏感檔案 ${review.sensitiveHits.join(', ')}，拒絕推送與開 PR`);
  }
  if (review.statusFiles.length > 0) {
    throw new Error(`尚有 ${review.statusFiles.length} 個未提交改動，請先喺泳道內完成 commit 再開 Draft PR`);
  }
  if (review.commits.length === 0) {
    throw new Error(`分支「${review.branch}」相較「${review.baseBranch}」沒有新提交`);
  }
  if (review.ownershipViolations.length > 0 && !opts.allowOwnershipOverride) {
    throw new Error(`越界修改攔截：以下檔案超出任務所有權契約：${review.ownershipViolations.join(', ')}`);
  }

  let task = review.linkedTask;
  if (opts.taskId) {
    const requestedTask = getTask(dataDir, opts.taskId);
    if (!requestedTask) {
      throw new Error(`安全攔截：找不到指定 taskId「${opts.taskId}」，拒絕略過 Verify 閘門`);
    }
    if (review.linkedTask && review.linkedTask.id !== requestedTask.id) {
      throw new Error(`安全攔截：此泳道已綁定任務 ${review.linkedTask.id}，禁止以 ${requestedTask.id} 替換繞過閘門`);
    }
    if (normalizeComparePath(requestedTask.workspace) !== normalizeComparePath(repoRoot)) {
      throw new Error(`安全攔截：任務 ${requestedTask.id} 並不屬於目標倉庫`);
    }
    if (!requestedTask.worktreePath || normalizeComparePath(requestedTask.worktreePath) !== normalizeComparePath(review.worktreePath)) {
      throw new Error(`安全攔截：任務 ${requestedTask.id} 未綁定於此泳道，拒絕代開 Draft PR`);
    }
    task = requestedTask;
  }

  if (task) {
    assertTaskControllable(dataDir, task);
    const pending = getIncompleteChecklist(task);
    if (pending.length > 0) {
      try {
        recordOptimizationEvent(dataDir, repoRoot, 'premature_close_blocked', 1);
      } catch {
        // non-fatal
      }
      throw new Error(`小任務未完成攔截（Completion Lock）：尚有 ${pending.length} 項小任務未完成，禁止開 PR 收工`);
    }
    if (!['verified', 'blind_reviewed'].includes(task.status)) {
      throw new Error(`狀態機攔截：任務 ${task.id} 目前狀態為「${task.status}」，必須先通過 Verify 處於 verified 或 blind_reviewed 先可推送開 PR`);
    }
  }

  const effectiveVerify = task ? task.lastVerify || null : review.effectiveVerify;
  if (!isVerifyBoundToLane(effectiveVerify, review.worktreePath, review.headFull)) {
    throw new Error('確定性閘門攔截：必須先對目前泳道與目前提交（HEAD）通過 Verify 實測（exit 0），先可以開 Draft PR');
  }

  const title = sanitizeUntrustedText(
    opts.title || (task ? `${task.issueNumber ? `fix: resolve #${task.issueNumber} ` : ''}${task.title}` : `feat: ${review.branch}`),
    160
  ).trim();

  const bodyLines = [];
  if (task?.issueNumber) bodyLines.push(`Closes #${task.issueNumber}`, '');
  if (opts.body) {
    bodyLines.push(sanitizeUntrustedText(opts.body, 8000), '');
  } else {
    bodyLines.push('## 改動摘要', ...review.commits.slice(0, 12).map((c) => `- \`${c.hash}\` ${c.message}`), '');
  }
  if (task?.checklist?.length) {
    bodyLines.push('## 小任務完成清單', ...task.checklist.map((c) => `- [x] ${c.text}${c.evidence ? `（${c.evidence}）` : ''}`), '');
  }
  bodyLines.push(
    '## Run-Centric 實測驗證證據',
    `- 提交：\`${review.head}\` ｜ 指令：\`${effectiveVerify.cmd}\`（exit ${effectiveVerify.exitCode}，${effectiveVerify.durationMs}ms，${effectiveVerify.ranAt}）`,
    '```text',
    sanitizeUntrustedText(effectiveVerify.outputTail, 2000),
    '```'
  );
  if (task?.lastReview) {
    bodyLines.push('', '## 紅隊盲審紀錄', `- 結論：${task.lastReview.verdict}（${task.lastReview.reviewer}）`, `- 備註：${task.lastReview.notes}`);
  }
  bodyLines.push('', '> 由 Antigravity ADE 指揮台建立為 **Draft PR**（Human-in-the-Loop Merge Gate，永不自動合併）。');

  const pushRes = safeExec('git', ['push', '-u', 'origin', '--', review.branch], {
    cwd: review.worktreePath,
    timeout: 45000,
  });
  if (!pushRes.ok) {
    throw new Error(`推送分支失敗：${sanitizeUntrustedText(pushRes.stderr || pushRes.stdout, 800)}`);
  }

  const prRes = safeExec(
    'gh',
    [
      'pr',
      'create',
      '--draft',
      `--base=${targetBase}`,
      `--head=${review.branch}`,
      `--title=${title}`,
      `--body=${bodyLines.join('\n')}`,
    ],
    { cwd: review.worktreePath, timeout: 45000 }
  );
  if (!prRes.ok) {
    throw new Error(`建立 Draft PR 失敗：${sanitizeUntrustedText(prRes.stderr || prRes.stdout, 800)}`);
  }

  const prUrl = prRes.stdout.trim().split(/\r?\n/).pop() || '';
  const prNumMatch = prUrl.match(/\/pull\/(\d+)/);
  const prNumber = prNumMatch ? Number(prNumMatch[1]) : null;

  let updatedTask = null;
  if (task) {
    updatedTask = transitionTask(dataDir, task.id, 'draft_pr_ready', {
      prUrl,
      prNumber,
      notes: `自動建立 Draft PR：${prUrl}`,
    }).task;
  }

  return {
    ok: true,
    prUrl,
    prNumber,
    draft: true,
    branch: review.branch,
    baseBranch: targetBase,
    updatedTask,
  };
}

export function removeLane(dataDir, workspace, worktreePath, opts = {}) {
  const repoRoot = assertSafeRepoPath(workspace);
  const { entry, isMain } = resolveRegisteredWorktree(repoRoot, worktreePath);
  if (isMain) {
    throw new Error('安全攔截：禁止移除主工作樹');
  }

  const wtPath = canonicalPath(entry.path);
  const exists = fs.existsSync(wtPath);
  if (exists && !opts.force) {
    const dirty = parseGitStatus(wtPath);
    if (dirty.length > 0) {
      throw new Error(`泳道尚有 ${dirty.length} 個未提交改動，請先提交或改用強制移除`);
    }
  }

  const rmArgs = ['worktree', 'remove'];
  if (opts.force) rmArgs.push('--force');
  rmArgs.push(entry.path);

  const rmRes = safeExec('git', rmArgs, { cwd: repoRoot, timeout: 20000 });
  if (!rmRes.ok) {
    if (!exists) {
      safeExec('git', ['worktree', 'prune'], { cwd: repoRoot, timeout: 10000 });
    } else {
      throw new Error(`移除 Worktree 失敗：${sanitizeUntrustedText(rmRes.stderr || rmRes.stdout, 500)}`);
    }
  }

  let branchDeleted = false;
  if (opts.deleteBranch && entry.branch) {
    assertSafeBranchName(entry.branch, { forbidProtected: true });
    const flag = opts.force ? '-D' : '-d';
    const brRes = safeExec('git', ['branch', flag, '--', entry.branch], { cwd: repoRoot, timeout: 10000 });
    branchDeleted = brRes.ok;
  }

  safeExec('git', ['worktree', 'prune'], { cwd: repoRoot, timeout: 10000 });
  return {
    ok: true,
    removedPath: wtPath,
    branch: entry.branch,
    branchDeleted,
  };
}

export function pruneOrphanLanes(dataDir, workspace) {
  const repoRoot = assertSafeRepoPath(workspace);
  const before = parsePorcelainWorktrees(repoRoot);
  const orphans = before.filter((w, idx) => idx > 0 && (w.prunable || !fs.existsSync(w.path)));

  safeExec('git', ['worktree', 'prune'], { cwd: repoRoot, timeout: 10000 });

  const baseWorktreeDir = path.join(dataDir, 'worktrees', repoSlugForPath(repoRoot));
  let cleanedDirs = 0;
  if (fs.existsSync(baseWorktreeDir)) {
    const activeSet = new Set(parsePorcelainWorktrees(repoRoot).map((w) => normalizeComparePath(w.path)));
    for (const ent of fs.readdirSync(baseWorktreeDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const full = path.join(baseWorktreeDir, ent.name);
      if (!isWithinDir(baseWorktreeDir, full)) continue;
      if (!activeSet.has(normalizeComparePath(full))) {
        try {
          const items = fs.readdirSync(full);
          if (items.length === 0) {
            fs.rmdirSync(full);
            cleanedDirs += 1;
          }
        } catch {
          // leave non-empty unregistered dirs untouched for safety
        }
      }
    }
  }

  return {
    ok: true,
    prunedCount: orphans.length,
    cleanedDirs,
  };
}
