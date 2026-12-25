import { execFile, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HOME = os.homedir();

export const PROTECTED_BRANCHES = new Set([
  'main',
  'master',
  'production',
  'prod',
  'release',
  'HEAD',
]);

const SENSITIVE_FILE_RE =
  /(?:^|\/)(?:\.env(?:\.(?!example$|sample$|template$|schema$|dist$).+)?|[^/]*\.env|id_(?:rsa|ed25519|ecdsa|dsa)|[^/]*\.(?:pem|key|p12|pfx|jks|keystore|ppk)|(?:wg[0-9]*|wireguard[^/]*|vpn[-_][^/]+)\.conf|credentials\.(?:json|ya?ml|toml)|[^/]*service[-_]?account[^/]*\.json|[^/]*client_secret[^/]*\.json|token\.json|\.(?:npmrc|pypirc|netrc|git-credentials|htpasswd|dev\.vars)|[^/]*\.tfstate(?:\.backup)?|secrets?\.(?:json|ya?ml|toml))$/i;

const ANSI_RE = new RegExp('\\u001B(?:[@-Z\\\\-_]|\\[[0-?]*[ -/]*[@-~])', 'g');
const BIDI_AND_CTRL_RE = /[\u202A-\u202E\u2066-\u2069\u200E\u200F\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const UNICODE_TAG_RE = /\uDB40[\uDC00-\uDC7F]/g;

const STRIPPED_CHILD_ENV_KEYS = [
  'ANTIGRAVITY_CSRF_TOKEN',
  'ANTIGRAVITY_LS_ADDRESS',
  'ANTIGRAVITY_PROJECT_ID',
  'ANTIGRAVITY_CONVERSATION_ID',
  'ANTIGRAVITY_ROOT_CONVERSATION_ID',
  'ANTIGRAVITY_TRAJECTORY_ID',
  'ANTIGRAVITY_AGENTAPI_EXE',
  'ADE_HTTP_TOKEN',
  'ADE_WEBHOOK_URL',
  'ADE_TELEGRAM_CHAT_ID',
];

export function sanitizedChildEnv(overrides = null) {
  const env = { ...process.env };
  for (const key of STRIPPED_CHILD_ENV_KEYS) {
    delete env[key];
  }
  if (overrides && typeof overrides === 'object') {
    for (const [k, v] of Object.entries(overrides)) {
      if (!STRIPPED_CHILD_ENV_KEYS.includes(k)) {
        env[k] = v;
      }
    }
  }
  return env;
}

export function sanitizeUntrustedText(input, maxLen = 12000) {
  let out = String(input ?? '')
    .replace(ANSI_RE, '')
    .replace(UNICODE_TAG_RE, '')
    .replace(BIDI_AND_CTRL_RE, '');
  if (maxLen > 0 && out.length > maxLen) {
    out = `${out.slice(0, maxLen)}\n…（已截斷，共 ${String(input).length} 字元）`;
  }
  return out;
}

export function resolveDataDir(cliArg) {
  const defaultDir = path.join(HOME, '.gemini', 'antigravity', 'plugin_data', 'ade-mission-control');
  const candidate = String(cliArg || process.env.ADE_DATA_DIR || '').trim();
  // Guard against unexpanded template placeholders like "${PLUGIN_DATA}"
  const raw = candidate && !candidate.includes('${') ? candidate : defaultDir;
  const resolved = path.resolve(raw);
  fs.mkdirSync(resolved, { recursive: true, mode: 0o700 });
  return fs.realpathSync(resolved);
}

export function safeExec(cmd, args = [], options = {}) {
  try {
    const out = execFileSync(cmd, args, {
      encoding: 'utf8',
      timeout: options.timeout ?? 12000,
      cwd: options.cwd,
      env: options.env || sanitizedChildEnv(),
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: options.maxBuffer ?? 4 * 1024 * 1024,
      windowsHide: true,
    });
    return { ok: true, stdout: out, stderr: '', status: 0 };
  } catch (err) {
    return {
      ok: false,
      stdout: String(err?.stdout || ''),
      stderr: String(err?.stderr || err?.message || ''),
      status: typeof err?.status === 'number' ? err.status : 1,
      timedOut: Boolean(err?.killed && err?.signal),
    };
  }
}

export function safeExecAsync(cmd, args = [], options = {}) {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      {
        encoding: 'utf8',
        timeout: options.timeout ?? 120000,
        cwd: options.cwd,
        env: options.env || sanitizedChildEnv(),
        maxBuffer: options.maxBuffer ?? 6 * 1024 * 1024,
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        if (!err) {
          resolve({ ok: true, stdout: String(stdout || ''), stderr: String(stderr || ''), status: 0, timedOut: false });
          return;
        }
        resolve({
          ok: false,
          stdout: String(stdout || ''),
          stderr: String(stderr || err.message || ''),
          status: typeof err.code === 'number' ? err.code : 1,
          timedOut: Boolean(err.killed && err.signal),
        });
      }
    );
  });
}

let cachedPython = null;
export function resolvePython() {
  if (cachedPython) return cachedPython;
  const candidates =
    process.platform === 'win32'
      ? [
          { cmd: 'python3', prefix: [] },
          { cmd: 'python', prefix: [] },
          { cmd: 'py', prefix: ['-3'] },
        ]
      : [
          { cmd: 'python3', prefix: [] },
          { cmd: 'python', prefix: [] },
        ];
  for (const c of candidates) {
    const res = safeExec(c.cmd, [...c.prefix, '--version'], { timeout: 3000 });
    if (res.ok && /Python 3\./i.test(`${res.stdout}\n${res.stderr}`)) {
      cachedPython = c;
      return c;
    }
  }
  cachedPython = { cmd: 'python3', prefix: [] };
  return cachedPython;
}

export function resolveNpmInvocation(npmArgs = []) {
  if (process.platform !== 'win32') {
    return { cmd: 'npm', args: npmArgs };
  }
  // Avoid Node CVE-2024-27980 EINVAL on execFile('npm.cmd') by invoking npm-cli.js directly via node
  const nodeDir = path.dirname(process.execPath);
  const candidates = [
    process.env.npm_execpath,
    path.join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    path.join(process.env.APPDATA || '', 'npm', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  ].filter(Boolean);
  for (const cliPath of candidates) {
    if (cliPath.endsWith('.js') && fs.existsSync(cliPath)) {
      return { cmd: process.execPath, args: [cliPath, ...npmArgs] };
    }
  }
  return { cmd: process.env.ComSpec || 'cmd.exe', args: ['/d', '/s', '/c', 'npm', ...npmArgs] };
}

export function canonicalPath(targetPath) {
  const abs = path.resolve(String(targetPath || ''));
  try {
    return fs.realpathSync(abs);
  } catch {
    return abs;
  }
}

export function normalizeComparePath(p) {
  const c = canonicalPath(p);
  return process.platform === 'win32' || process.platform === 'darwin' ? c.toLowerCase() : c;
}

export function isWithinDir(parentDir, childPath) {
  const parent = normalizeComparePath(parentDir);
  const child = normalizeComparePath(childPath);
  const rel = path.relative(parent, child);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function isForbiddenPath(candidatePath) {
  const norm = normalizeComparePath(candidatePath);
  const root = normalizeComparePath(path.parse(norm).root);
  if (norm === root) return true;

  const homeNorm = normalizeComparePath(HOME);
  if (norm === homeNorm) return true;

  const forbiddenExactOrPrefix = [
    path.join(HOME, '.ssh'),
    path.join(HOME, '.aws'),
    path.join(HOME, '.gnupg'),
    path.join(HOME, '.oci'),
    path.join(HOME, '.kube'),
    path.join(HOME, '.docker'),
    path.join(HOME, '.gemini', 'config'),
    '/etc',
    '/private/etc',
    '/System',
    '/usr',
    '/bin',
    '/sbin',
    '/var/root',
    '/private/var/root',
    '/root',
    '/proc',
    '/sys',
    'C:\\Windows',
    process.env.SystemRoot || '',
  ]
    .filter(Boolean)
    .map((p) => normalizeComparePath(p));

  for (const bad of forbiddenExactOrPrefix) {
    if (norm === bad || norm.startsWith(`${bad}${path.sep}`)) {
      return true;
    }
  }
  return false;
}

export function assertSafeRepoPath(candidatePath) {
  if (!candidatePath || typeof candidatePath !== 'string') {
    throw new Error('必須提供有效嘅倉庫路徑');
  }
  // Preserve trailing spaces in directory names (e.g. "/path/to/my-repo "), only strip line breaks
  const cleaned = candidatePath.replace(/[\r\n]+$/g, '');
  const abs = path.resolve(cleaned);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    throw new Error(`路徑不存在或並非資料夾：${cleaned}`);
  }
  const real = fs.realpathSync(abs);
  if (isForbiddenPath(real)) {
    throw new Error(`安全攔截：拒絕存取系統或機密目錄（${real}）`);
  }

  const top = safeExec('git', ['rev-parse', '--show-toplevel'], { cwd: real, timeout: 4000 });
  const rawTop = top.stdout.replace(/[\r\n]+$/g, '');
  if (!top.ok || !rawTop) {
    throw new Error(`目標路徑並非 Git 倉庫：${real}`);
  }
  const repoRoot = fs.realpathSync(rawTop);
  if (isForbiddenPath(repoRoot)) {
    throw new Error(`安全攔截：Git 根目錄位於受保護位置（${repoRoot}）`);
  }
  return repoRoot;
}

export function assertSafeSlug(rawSlug) {
  const slug = String(rawSlug || '')
    .trim()
    .toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{1,47}$/.test(slug)) {
    throw new Error('泳道代號（slug）只允許 2–48 位小寫英文、數字、連字號或底線，且必須以字母或數字開頭');
  }
  return slug;
}

export function assertSafeBranchName(rawBranch, { forbidProtected = true } = {}) {
  const branch = String(rawBranch || '').trim();
  if (!branch) {
    throw new Error('分支名稱不能為空');
  }
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,79}$/.test(branch) ||
    branch.includes('..') ||
    branch.includes('@{') ||
    branch.includes('//') ||
    branch.endsWith('/') ||
    branch.endsWith('.') ||
    branch.split('/').some((seg) => seg.endsWith('.lock')) ||
    branch.startsWith('-') ||
    /^refs\//i.test(branch)
  ) {
    throw new Error(`非法分支名稱：${branch}`);
  }
  const lower = branch.toLowerCase();
  if (forbidProtected && (PROTECTED_BRANCHES.has(branch) || PROTECTED_BRANCHES.has(lower))) {
    throw new Error(`安全攔截：禁止對受保護分支（${branch}）執行此操作`);
  }
  return branch;
}

export function scanSensitivePaths(pathsList = []) {
  const hits = [];
  const seen = new Set();
  for (const item of pathsList) {
    const clean = String(item || '')
      .replace(/\\/g, '/')
      .replace(/^\.\/+/, '')
      .trim();
    if (!clean || seen.has(clean)) continue;
    if (SENSITIVE_FILE_RE.test(clean)) {
      seen.add(clean);
      hits.push(clean);
    }
  }
  return hits;
}

export function toFileUri(absPath) {
  try {
    return pathToFileURL(path.resolve(absPath)).href;
  } catch {
    return '';
  }
}

export function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

export function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

export function readJsonStrict(filePath, defaultValue) {
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return defaultValue;
    throw new Error(`無法讀取持久狀態檔 ${path.basename(filePath)}：${err.message}`);
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    const backup = `${filePath}.corrupt.${Date.now()}`;
    try {
      fs.copyFileSync(filePath, backup);
    } catch {
      // best effort backup
    }
    throw new Error(`持久狀態檔 ${path.basename(filePath)} JSON 損毀（已備份至 ${path.basename(backup)}），拒絕靜默清空覆寫：${err.message}`);
  }
}

export function withFileLock(targetFilePath, fn) {
  const dir = path.dirname(targetFilePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lockPath = `${targetFilePath}.lock`;
  const deadline = Date.now() + 4000;
  let fd = null;

  while (fd === null) {
    try {
      fd = fs.openSync(lockPath, 'wx', 0o600);
      fs.writeSync(fd, `${process.pid}:${Date.now()}\n`);
    } catch (err) {
      if (err && err.code === 'EEXIST') {
        try {
          const st = fs.statSync(lockPath);
          if (Date.now() - st.mtimeMs > 15000) {
            fs.unlinkSync(lockPath);
            continue;
          }
        } catch {
          continue;
        }
        if (Date.now() > deadline) {
          throw new Error(`狀態檔鎖定逾時（${path.basename(targetFilePath)}），請稍後重試`);
        }
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
        continue;
      }
      throw err;
    }
  }

  try {
    return fn();
  } finally {
    try {
      fs.closeSync(fd);
    } catch {
      // ignore
    }
    try {
      fs.unlinkSync(lockPath);
    } catch {
      // ignore
    }
  }
}

export function validateLocalLsAddress(rawAddr) {
  const addr = String(rawAddr || '').trim();
  if (!addr) return null;
  const match = addr.match(/^(localhost|127\.0\.0\.1|\[::1\]):(\d{1,5})$/i);
  if (!match) return null;
  const port = Number(match[2]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return `${match[1]}:${port}`;
}

export function repoSlugForPath(repoRoot) {
  const base = path
    .basename(repoRoot.trim())
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'repo';
  const hash = crypto.createHash('sha256').update(normalizeComparePath(repoRoot)).digest('hex').slice(0, 6);
  return `${base.slice(0, 28)}-${hash}`;
}

export function shortHash(input) {
  return crypto.createHash('sha256').update(String(input ?? '')).digest('hex').slice(0, 16);
}

export const VISUAL_PROOF_MAX_FILE_BYTES = 768 * 1024; // 768 KiB per screenshot
export const VISUAL_PROOF_MAX_TOTAL_BYTES = 1536 * 1024; // 1.5 MiB raw total payload

const VISUAL_PROOF_EXT_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export function detectRasterImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return '';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return '';
}

function hasSymlinkInRelativeChain(rootDir, relPosix) {
  const parts = String(relPosix || '')
    .split('/')
    .filter(Boolean);
  let cur = rootDir;
  for (const part of parts) {
    cur = path.join(cur, part);
    const lst = fs.lstatSync(cur);
    if (lst.isSymbolicLink()) return true;
  }
  return false;
}

export function readSafeVisualProof(worktreeRoot, candidatePath, opts = {}) {
  const maxBytes = Math.min(
    Math.max(Number(opts.maxBytes) || VISUAL_PROOF_MAX_FILE_BYTES, 1024),
    VISUAL_PROOF_MAX_FILE_BYTES
  );
  if (!worktreeRoot || !candidatePath) {
    return { ok: false, reason: 'invalid_path' };
  }

  let realRoot;
  try {
    realRoot = fs.realpathSync(path.resolve(String(worktreeRoot)));
  } catch {
    return { ok: false, reason: 'invalid_root' };
  }
  if (isForbiddenPath(realRoot)) {
    return { ok: false, reason: 'forbidden_root' };
  }

  const rawCand = String(candidatePath);
  const inputRoot = path.resolve(String(worktreeRoot));
  let absCand;
  if (path.isAbsolute(rawCand)) {
    const resolvedCand = path.resolve(rawCand);
    const relFromInput = path.relative(inputRoot, resolvedCand);
    if (relFromInput && !relFromInput.startsWith('..') && !path.isAbsolute(relFromInput)) {
      absCand = path.resolve(realRoot, relFromInput);
    } else {
      absCand = resolvedCand;
    }
  } else {
    absCand = path.resolve(realRoot, rawCand);
  }
  const relNative = path.relative(realRoot, absCand);
  if (!relNative || relNative.startsWith('..') || path.isAbsolute(relNative)) {
    return { ok: false, reason: 'outside_worktree' };
  }
  const relPosix = relNative.split(path.sep).join('/');
  if (relPosix.split('/').includes('..')) {
    return { ok: false, reason: 'outside_worktree' };
  }
  if (scanSensitivePaths([relPosix]).length > 0) {
    return { ok: false, reason: 'sensitive_path' };
  }

  const ext = path.extname(relPosix).toLowerCase();
  const expectedMime = VISUAL_PROOF_EXT_MIME[ext];
  if (!expectedMime) {
    return { ok: false, reason: 'unsupported_format' };
  }

  try {
    if (hasSymlinkInRelativeChain(realRoot, relPosix)) {
      return { ok: false, reason: 'symlink_blocked' };
    }
    const lst = fs.lstatSync(absCand);
    if (!lst.isFile() || lst.isSymbolicLink()) {
      return { ok: false, reason: 'not_regular_file' };
    }
    const realFile = fs.realpathSync(absCand);
    if (!isWithinDir(realRoot, realFile) || isForbiddenPath(realFile)) {
      return { ok: false, reason: 'outside_worktree' };
    }
    if (lst.size <= 0) {
      return { ok: false, reason: 'empty_file' };
    }
    if (lst.size > maxBytes) {
      return { ok: false, reason: 'size_cap_exceeded', bytes: lst.size };
    }

    const fd = fs.openSync(realFile, 'r');
    try {
      const fst = fs.fstatSync(fd);
      if (!fst.isFile() || fst.size <= 0) {
        return { ok: false, reason: 'empty_file' };
      }
      if (fst.size > maxBytes) {
        return { ok: false, reason: 'size_cap_exceeded', bytes: fst.size };
      }
      const buf = Buffer.allocUnsafe(fst.size);
      let offset = 0;
      while (offset < fst.size) {
        const read = fs.readSync(fd, buf, offset, fst.size - offset, offset);
        if (read <= 0) break;
        offset += read;
      }
      const slice = offset === fst.size ? buf : buf.subarray(0, offset);
      const actualMime = detectRasterImageMime(slice);
      if (!actualMime || actualMime !== expectedMime) {
        return { ok: false, reason: 'invalid_image_signature' };
      }
      return {
        ok: true,
        relPath: sanitizeUntrustedText(relPosix, 200),
        name: sanitizeUntrustedText(path.basename(relPosix), 100),
        mime: actualMime,
        bytes: slice.length,
        mtimeMs: Math.round(fst.mtimeMs),
        dataUrl: `data:${actualMime};base64,${slice.toString('base64')}`,
      };
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return { ok: false, reason: 'read_failed' };
  }
}
