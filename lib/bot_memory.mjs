import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  isWithinDir,
  normalizeComparePath,
  readJsonSafe,
  readJsonStrict,
  sanitizeUntrustedText,
  withFileLock,
  writeJsonAtomic,
} from './security.mjs';

export const BUILTIN_BOT_IDS = new Set([
  'boss',
  'architect',
  'coder',
  'debugger',
  'ui',
  'qa',
  'redteam',
  'optimizer',
  'shipper',
]);

const RESERVED_BOT_IDS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'squad',
  'auto',
  'custom',
  'red_team',
  'red-team',
  'all',
  'none',
  'null',
  'undefined',
]);

export const MAX_PLAYBOOK_LINES = 20;
export const MAX_PLAYBOOK_TOKENS = 300;
export const MAX_PLAYBOOK_CHARS = MAX_PLAYBOOK_TOKENS * 3.5; // 1050 chars
export const MAX_DIGEST_TOKENS = 150;
export const MAX_DIGEST_CHARS = Math.floor(MAX_DIGEST_TOKENS * 3.5); // 525 chars
export const MAX_LESSON_TOKENS = 250;
export const MAX_LESSON_CHARS = Math.floor(MAX_LESSON_TOKENS * 3.5); // 875 chars
export const MAX_SINGLE_LESSON_CHARS = 260;
export const MAX_LESSONS_PER_BOT = 100;

export const ALLOWED_AVATAR_STYLES = new Set([
  'visor',
  'round',
  'box',
  'antenna',
  'crown',
  'shield',
]);

export const ALLOWED_ACCENT_COLORS = new Set([
  '#5e6ad2',
  '#38bdf8',
  '#22c55e',
  '#f59e0b',
  '#ec4899',
  '#a78bfa',
  '#14b8a6',
  '#f97316',
  '#ef4444',
]);

export const ROUTE_TO_LEGACY_TIER = {
  neon: 'pro',
  carbon: 'pro',
  pro: 'pro',
  helium: 'flash',
  flash: 'flash',
  hydrogen: 'flash_lite',
  flash_lite: 'flash_lite',
};

const SAFE_BOT_ID_RE = /^[a-z][a-z0-9_-]{1,31}$/;
const SAFE_LESSON_ID_RE = /^L-[A-F0-9]{6,12}$/;
const LESSON_LINE_RE =
  /^- \[(L-[A-F0-9]{6,12})\] \((\d{4}-\d{2}-\d{2})\)(?: \[source: ([a-z_-]{1,20})\])? (.+)$/;

const CJK_CHAR_RE = /[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/g;

export function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  const cjkMatches = s.match(CJK_CHAR_RE);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const asciiCount = Math.max(0, s.length - cjkCount);
  // Conservative weighted estimate: ~1.25 tok per CJK char + ~1 tok per 3.5 ASCII chars
  return Math.ceil(asciiCount / 3.5 + cjkCount * 1.25);
}

function assertNotSymlink(targetPath, label) {
  try {
    if (fs.lstatSync(targetPath).isSymbolicLink()) {
      throw new Error(`Security block: symlink rejected at ${label}`);
    }
    return true;
  } catch (err) {
    if (err?.code === 'ENOENT') return false;
    throw err;
  }
}

function getBotsRoot(dataDir) {
  const root = path.join(path.resolve(dataDir), 'bots');
  assertNotSymlink(root, 'bots/');
  return root;
}

function ensureBotsRoot(dataDir) {
  const root = getBotsRoot(dataDir);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  assertNotSymlink(root, 'bots/');
  return root;
}

export function assertSafeBotId(rawId) {
  const id = typeof rawId === 'string' ? rawId.trim().toLowerCase() : '';
  if (!SAFE_BOT_ID_RE.test(id) || RESERVED_BOT_IDS.has(id)) {
    throw new Error('Invalid bot ID (2-32 chars, lowercase letters/digits/-/_ starting with a letter)');
  }
  return id;
}

export function slugifyBotId(rawName) {
  const base = sanitizeUntrustedText(typeof rawName === 'string' ? rawName : '', 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 22);
  const rand = crypto.randomBytes(2).toString('hex');
  const candidate = base.length >= 2 && /^[a-z]/.test(base) ? `${base}-${rand}` : `bot-${rand}`;
  return assertSafeBotId(candidate);
}

function getBotDir(dataDir, botId, { create = false } = {}) {
  const id = assertSafeBotId(botId);
  const root = create ? ensureBotsRoot(dataDir) : getBotsRoot(dataDir);
  const baseRoot = fs.existsSync(root) ? fs.realpathSync(root) : path.resolve(root);
  const dir = path.join(baseRoot, id);
  if (create) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  assertNotSymlink(dir, `bots/${id}`);
  if (!isWithinDir(baseRoot, dir)) {
    throw new Error('Security block: bot path escapes dataDir/bots');
  }
  return { id, dir, root: baseRoot };
}

function botLockFile(dataDir, botId) {
  const id = assertSafeBotId(botId);
  const root = ensureBotsRoot(dataDir);
  const locksDir = path.join(root, '.locks');
  assertNotSymlink(locksDir, 'bots/.locks');
  fs.mkdirSync(locksDir, { recursive: true, mode: 0o700 });
  return path.join(locksDir, `${id}.meta`);
}

function squadFilePath(dataDir) {
  const root = getBotsRoot(dataDir);
  const file = path.join(root, 'squad.json');
  assertNotSymlink(file, 'bots/squad.json');
  return file;
}

function writeTextAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function readTextSafe(filePath, label) {
  if (!assertNotSymlink(filePath, label)) return '';
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err?.code === 'ENOENT') return '';
    throw err;
  }
}

export function normalizePlaybook(rawText) {
  const clean = sanitizeUntrustedText(typeof rawText === 'string' ? rawText : '', MAX_PLAYBOOK_CHARS * 2)
    .replace(/\r\n?/g, '\n');
  const rawLines = clean.split('\n');
  let truncated = false;
  const keptLines = rawLines.slice(0, MAX_PLAYBOOK_LINES);
  if (rawLines.length > MAX_PLAYBOOK_LINES) truncated = true;
  let joined = keptLines.join('\n').trim();
  if (joined.length > MAX_PLAYBOOK_CHARS) {
    joined = joined.slice(0, Math.floor(MAX_PLAYBOOK_CHARS)).trimEnd();
    truncated = true;
  }
  // Also enforce weighted CJK token ceiling (<=300 tok)
  while (joined.length > 0 && estimateTokens(joined) > MAX_PLAYBOOK_TOKENS) {
    joined = joined.slice(0, Math.max(0, joined.length - Math.max(4, Math.ceil((estimateTokens(joined) - MAX_PLAYBOOK_TOKENS) * 0.8)))).trimEnd();
    truncated = true;
  }
  return { text: joined, truncated, lineCount: joined ? joined.split('\n').length : 0 };
}

function sanitizeLessonText(rawText) {
  const single = sanitizeUntrustedText(typeof rawText === 'string' ? rawText : '', MAX_SINGLE_LESSON_CHARS * 2)
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!single) throw new Error('Lesson rule text cannot be empty');
  return single.length > MAX_SINGLE_LESSON_CHARS ? single.slice(0, MAX_SINGLE_LESSON_CHARS).trim() : single;
}

function serializeLessons(botId, lessons, rawExtraLines = []) {
  const header = `# Lessons — ${botId}\n\n`;
  const rows = lessons.map((l) => {
    const src = /^[a-z_-]{1,20}$/.test(l.source || '') ? l.source : 'manual';
    const day = /^\d{4}-\d{2}-\d{2}$/.test(l.date || '') ? l.date : new Date().toISOString().slice(0, 10);
    return `- [${l.id}] (${day}) [source: ${src}] ${l.text}`;
  });
  const extras = Array.isArray(rawExtraLines) ? rawExtraLines.filter((ln) => typeof ln === 'string' && ln.trim()) : [];
  const body = [...rows, ...extras];
  if (!body.length) return header;
  return `${header}${body.join('\n')}\n`;
}

function parseLessonsWithExtras(rawMd) {
  const lessons = [];
  const extraLines = [];
  const lines = String(rawMd || '').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^#\s+Lessons\s+—\s+/.test(trimmed)) continue;
    const m = line.match(LESSON_LINE_RE);
    if (!m) {
      extraLines.push(line);
      continue;
    }
    lessons.push({
      id: m[1],
      date: m[2],
      source: m[3] || 'manual',
      text: m[4].trim(),
    });
  }
  return { lessons, extraLines };
}

function parseLessons(rawMd) {
  return parseLessonsWithExtras(rawMd).lessons;
}

function normalizeModelRouteChoice(rawRoute) {
  const r = typeof rawRoute === 'string' ? rawRoute.trim().toLowerCase() : '';
  if (['neon', 'helium', 'carbon', 'hydrogen', 'pro', 'flash', 'flash_lite'].includes(r)) {
    return r;
  }
  return 'helium';
}

function defaultCustomPlaybook({ name, specialty, readOnly }) {
  const roleKind = readOnly
    ? 'Role: Read-only auditor (never modify source files; output APPROVE or file:line findings).'
    : 'Role: Worktree writer (edit only owned files inside an isolated lane; run verify before shipping).';
  return normalizePlaybook(
    [
      `# ${sanitizeUntrustedText(name, 60)}`,
      `Specialty: ${sanitizeUntrustedText(specialty || 'General engineering task', 140)}`,
      roleKind,
      'Always keep diffs minimal, cite real command output, and stop after 2 no-progress steps.',
    ].join('\n')
  ).text;
}

function normalizeProfile(id, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = sanitizeUntrustedText(typeof raw.name === 'string' ? raw.name : '', 48).trim();
  if (!name) return null;
  const shortName = sanitizeUntrustedText(typeof raw.shortName === 'string' && raw.shortName.trim() ? raw.shortName : name.slice(0, 10), 16).trim();
  const specialty = sanitizeUntrustedText(typeof raw.specialty === 'string' ? raw.specialty : raw.summary || '', 160).trim();
  const modelRoute = normalizeModelRouteChoice(raw.modelRoute || raw.tier);
  const fallbackModel = ROUTE_TO_LEGACY_TIER[modelRoute] || 'flash';
  const readOnly = Boolean(raw.readOnly);
  const avatarStyle = ALLOWED_AVATAR_STYLES.has(raw.avatarStyle) ? raw.avatarStyle : readOnly ? 'shield' : 'visor';
  const accentColor = ALLOWED_ACCENT_COLORS.has(raw.accentColor) ? raw.accentColor : readOnly ? '#a78bfa' : '#5e6ad2';

  return {
    id,
    name,
    shortName,
    enName: name,
    specialty,
    summary: specialty,
    icon: readOnly ? 'radar' : 'sparkles',
    tier: fallbackModel,
    modelRoute,
    fallbackModel,
    tierLabel: `${modelRoute[0].toUpperCase()}${modelRoute.slice(1)}`,
    readOnly,
    needsLane: !readOnly,
    avatarStyle,
    accentColor,
    isCustom: true,
    workflow: readOnly
      ? ['Inspect diff', 'Check boundaries', 'Report evidence', 'Confirm verdict']
      : ['Open worktree', 'Apply minimal fix', 'Verify exit 0', 'Hand off delta'],
    abilities: [specialty || 'Custom workflow'],
    defaultHandoffs: readOnly ? ['coder', 'boss'] : ['qa', 'redteam'],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export function listCustomBots(dataDir) {
  const root = getBotsRoot(dataDir);
  if (!fs.existsSync(root)) return [];
  const entries = fs.readdirSync(root, { withFileTypes: true });
  const bots = [];
  for (const ent of entries) {
    if (!ent.isDirectory() || ent.isSymbolicLink()) continue;
    const id = ent.name;
    if (BUILTIN_BOT_IDS.has(id) || !SAFE_BOT_ID_RE.test(id) || RESERVED_BOT_IDS.has(id)) continue;
    const profilePath = path.join(root, id, 'profile.json');
    if (!assertNotSymlink(profilePath, `bots/${id}/profile.json`)) continue;
    const raw = readJsonSafe(profilePath, null);
    const prof = normalizeProfile(id, raw);
    if (prof) bots.push(prof);
  }
  bots.sort((a, b) => a.name.localeCompare(b.name));
  return bots;
}

export function getCustomBot(dataDir, botId) {
  const id = assertSafeBotId(botId);
  if (BUILTIN_BOT_IDS.has(id)) return null;
  const { dir } = getBotDir(dataDir, id, { create: false });
  const profilePath = path.join(dir, 'profile.json');
  if (!assertNotSymlink(profilePath, `bots/${id}/profile.json`)) return null;
  return normalizeProfile(id, readJsonSafe(profilePath, null));
}

export function getBotPlaybook(dataDir, botId) {
  let id;
  try {
    id = assertSafeBotId(botId);
  } catch {
    return '';
  }
  try {
    const { dir } = getBotDir(dataDir, id, { create: false });
    const pbPath = path.join(dir, 'playbook.md');
    return normalizePlaybook(readTextSafe(pbPath, `bots/${id}/playbook.md`)).text;
  } catch {
    return '';
  }
}

export function saveCustomBot(dataDir, input = {}) {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid custom bot payload');
  }
  const rawId = typeof input.id === 'string' && input.id.trim() ? input.id.trim().toLowerCase() : '';

  // Allow editing static playbook.md on a built-in bot without mutating built-in identity
  if (rawId && BUILTIN_BOT_IDS.has(rawId)) {
    const pb = normalizePlaybook(input.playbook ?? '');
    return withFileLock(botLockFile(dataDir, rawId), () => {
      const { dir } = getBotDir(dataDir, rawId, { create: true });
      const pbPath = path.join(dir, 'playbook.md');
      assertNotSymlink(pbPath, `bots/${rawId}/playbook.md`);
      writeTextAtomic(pbPath, `${pb.text}\n`);
      return {
        ok: true,
        id: rawId,
        isBuiltinPlaybook: true,
        playbook: pb.text,
        playbookTruncated: pb.truncated,
        lineCount: pb.lineCount,
      };
    });
  }

  const name = sanitizeUntrustedText(typeof input.name === 'string' ? input.name : '', 48).trim();
  if (!name) throw new Error('Bot name is required');
  const id = rawId ? assertSafeBotId(rawId) : slugifyBotId(name);
  if (BUILTIN_BOT_IDS.has(id)) {
    throw new Error('Cannot overwrite a built-in bot ID');
  }

  const specialty = sanitizeUntrustedText(typeof input.specialty === 'string' ? input.specialty : '', 160).trim();
  const shortName = sanitizeUntrustedText(
    typeof input.shortName === 'string' && input.shortName.trim() ? input.shortName : name.slice(0, 10),
    16
  ).trim();
  const modelRoute = normalizeModelRouteChoice(input.modelRoute);
  const fallbackModel = ROUTE_TO_LEGACY_TIER[modelRoute] || 'flash';
  const readOnly = Boolean(input.readOnly);
  const avatarStyle = ALLOWED_AVATAR_STYLES.has(input.avatarStyle) ? input.avatarStyle : readOnly ? 'shield' : 'visor';
  const accentColor = ALLOWED_ACCENT_COLORS.has(input.accentColor) ? input.accentColor : readOnly ? '#a78bfa' : '#5e6ad2';

  return withFileLock(botLockFile(dataDir, id), () => {
    const { dir } = getBotDir(dataDir, id, { create: true });
    const profilePath = path.join(dir, 'profile.json');
    const pbPath = path.join(dir, 'playbook.md');
    const lessonsPath = path.join(dir, 'lessons.md');
    assertNotSymlink(profilePath, `bots/${id}/profile.json`);
    assertNotSymlink(pbPath, `bots/${id}/playbook.md`);
    assertNotSymlink(lessonsPath, `bots/${id}/lessons.md`);

    const prev = readJsonSafe(profilePath, null);
    const now = new Date().toISOString();
    const record = {
      id,
      name,
      shortName,
      specialty,
      modelRoute,
      fallbackModel,
      tier: fallbackModel,
      readOnly,
      avatarStyle,
      accentColor,
      isCustom: true,
      createdAt: typeof prev?.createdAt === 'string' && prev.createdAt ? prev.createdAt : now,
      updatedAt: now,
    };
    writeJsonAtomic(profilePath, record);

    const pbSource =
      input.playbook !== undefined
        ? input.playbook
        : fs.existsSync(pbPath)
          ? readTextSafe(pbPath, `bots/${id}/playbook.md`)
          : defaultCustomPlaybook({ name, specialty, readOnly });
    const pb = normalizePlaybook(pbSource);
    writeTextAtomic(pbPath, `${pb.text}\n`);

    if (!fs.existsSync(lessonsPath)) {
      writeTextAtomic(lessonsPath, serializeLessons(id, []));
    }

    // Newly created custom bots join existing workspace squads by default so users can use them immediately
    if (!prev) {
      const sPath = squadFilePath(dataDir);
      if (fs.existsSync(sPath)) {
        withFileLock(sPath, () => {
          const store = readSquadStore(dataDir);
          let touched = false;
          for (const [k, ids] of Object.entries(store.workspaces)) {
            if (Array.isArray(ids) && !ids.includes(id)) {
              store.workspaces[k] = [...ids, id];
              touched = true;
            }
          }
          if (touched) writeJsonAtomic(sPath, store);
        });
      }
    }

    return {
      ok: true,
      bot: normalizeProfile(id, record),
      playbook: pb.text,
      playbookTruncated: pb.truncated,
    };
  });
}

export function deleteCustomBot(dataDir, botId) {
  const id = assertSafeBotId(botId);
  if (BUILTIN_BOT_IDS.has(id)) {
    throw new Error('Built-in bots cannot be deleted');
  }
  const check = getBotDir(dataDir, id, { create: false });
  if (!fs.existsSync(check.dir)) {
    throw new Error(`Custom bot not found: ${id}`);
  }
  withFileLock(botLockFile(dataDir, id), () => {
    const { root, dir } = getBotDir(dataDir, id, { create: false });
    if (!fs.existsSync(dir)) {
      throw new Error(`Custom bot not found: ${id}`);
    }
    assertNotSymlink(dir, `bots/${id}`);
    if (!isWithinDir(root, dir)) {
      throw new Error('Security block: refusing to delete path outside bots/');
    }
    fs.rmSync(dir, { recursive: true, force: false });
  });

  // Clean ID out of saved squad lists and task bindings outside per-bot lock (no nested locks)
  const sPath = squadFilePath(dataDir);
  withFileLock(sPath, () => {
    if (!fs.existsSync(sPath)) return;
    const store = readSquadStore(dataDir);
    for (const [k, ids] of Object.entries(store.workspaces)) {
      store.workspaces[k] = Array.isArray(ids) ? ids.filter((x) => x !== id) : [];
    }
    for (const [tid, bid] of Object.entries(store.taskBindings)) {
      if (bid === id) delete store.taskBindings[tid];
    }
    writeJsonAtomic(sPath, store);
  });
  return { ok: true, deleted: id };
}

export function listBotLessons(dataDir, botId) {
  const id = assertSafeBotId(botId);
  const { dir } = getBotDir(dataDir, id, { create: false });
  const lessonsPath = path.join(dir, 'lessons.md');
  const rawMd = readTextSafe(lessonsPath, `bots/${id}/lessons.md`);
  const lessons = parseLessons(rawMd);
  const playbook = getBotPlaybook(dataDir, id);
  return {
    ok: true,
    botId: id,
    lessons,
    count: lessons.length,
    playbook,
    exportMarkdown: rawMd || serializeLessons(id, []),
  };
}

export function addBotLesson(dataDir, botId, { text, source = 'manual', humanConfirmed = false } = {}) {
  if (humanConfirmed !== true) {
    throw new Error('Safety block: explicit human confirmation is required before saving a lesson to bot memory');
  }
  const id = assertSafeBotId(botId);
  const cleanText = sanitizeLessonText(text);
  const safeSource = ['fix', 'unlock', 'manual'].includes(source) ? source : 'manual';

  return withFileLock(botLockFile(dataDir, id), () => {
    const { dir } = getBotDir(dataDir, id, { create: true });
    const lessonsPath = path.join(dir, 'lessons.md');
    assertNotSymlink(lessonsPath, `bots/${id}/lessons.md`);
    const { lessons: existing, extraLines } = parseLessonsWithExtras(readTextSafe(lessonsPath, `bots/${id}/lessons.md`));

    // Deduplicate exact match (case-insensitive)
    const dup = existing.find((l) => l.text.toLowerCase() === cleanText.toLowerCase());
    if (dup) {
      return { ok: true, botId: id, lesson: dup, duplicate: true, count: existing.length };
    }

    const lesson = {
      id: `L-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      date: new Date().toISOString().slice(0, 10),
      source: safeSource,
      text: cleanText,
    };
    const next = [lesson, ...existing].slice(0, MAX_LESSONS_PER_BOT);
    writeTextAtomic(lessonsPath, serializeLessons(id, next, extraLines));
    return { ok: true, botId: id, lesson, duplicate: false, count: next.length };
  });
}

export function updateBotLesson(dataDir, botId, lessonId, { text } = {}) {
  const id = assertSafeBotId(botId);
  const lid = typeof lessonId === 'string' ? lessonId.trim().toUpperCase() : '';
  if (!SAFE_LESSON_ID_RE.test(lid)) throw new Error('Invalid lesson ID');
  const cleanText = sanitizeLessonText(text);

  return withFileLock(botLockFile(dataDir, id), () => {
    const { dir } = getBotDir(dataDir, id, { create: false });
    const lessonsPath = path.join(dir, 'lessons.md');
    const { lessons: existing, extraLines } = parseLessonsWithExtras(readTextSafe(lessonsPath, `bots/${id}/lessons.md`));
    const idx = existing.findIndex((l) => l.id === lid);
    if (idx < 0) throw new Error(`Lesson not found: ${lid}`);
    existing[idx] = { ...existing[idx], text: cleanText, date: new Date().toISOString().slice(0, 10) };
    writeTextAtomic(lessonsPath, serializeLessons(id, existing, extraLines));
    return { ok: true, botId: id, lesson: existing[idx], count: existing.length };
  });
}

export function deleteBotLesson(dataDir, botId, lessonId) {
  const id = assertSafeBotId(botId);
  const lid = typeof lessonId === 'string' ? lessonId.trim().toUpperCase() : '';
  if (!SAFE_LESSON_ID_RE.test(lid)) throw new Error('Invalid lesson ID');

  return withFileLock(botLockFile(dataDir, id), () => {
    const { dir } = getBotDir(dataDir, id, { create: false });
    const lessonsPath = path.join(dir, 'lessons.md');
    const { lessons: existing, extraLines } = parseLessonsWithExtras(readTextSafe(lessonsPath, `bots/${id}/lessons.md`));
    const next = existing.filter((l) => l.id !== lid);
    if (next.length === existing.length) throw new Error(`Lesson not found: ${lid}`);
    writeTextAtomic(lessonsPath, serializeLessons(id, next, extraLines));
    return { ok: true, botId: id, deleted: lid, count: next.length };
  });
}

/* ==================== Lightweight BM25 Top-3 Retrieval (<=250 Tokens) ==================== */
function tokenizeForBm25(text) {
  const lower = sanitizeUntrustedText(String(text || ''), 4000).toLowerCase();
  const tokens = [];
  // Latin / digit words (min len 2)
  const latin = lower.match(/[a-z0-9_./-]{2,}/g) || [];
  for (const w of latin) {
    tokens.push(w);
    if (w.includes('/') || w.includes('.') || w.includes('-') || w.includes('_')) {
      for (const part of w.split(/[./_-]+/)) {
        if (part.length >= 2) tokens.push(part);
      }
    }
  }
  // CJK characters (unigrams + bigrams for Cantonese / Mandarin / Japanese / Korean)
  const cjkRuns = lower.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g) || [];
  for (const run of cjkRuns) {
    for (let i = 0; i < run.length; i += 1) {
      tokens.push(run[i]);
      if (i + 1 < run.length) tokens.push(run.slice(i, i + 2));
    }
  }
  return tokens;
}

export function retrieveTopLessons(lessons, queryText, { k = 3, maxTokens = MAX_LESSON_TOKENS } = {}) {
  const docs = Array.isArray(lessons) ? lessons.filter((l) => l && typeof l.text === 'string' && l.text.trim()) : [];
  if (!docs.length) return { items: [], text: '', estTokens: 0 };
  const qTokens = Array.from(new Set(tokenizeForBm25(queryText)));
  if (!qTokens.length) return { items: [], text: '', estTokens: 0 };

  const N = docs.length;
  const tokenizedDocs = docs.map((d) => tokenizeForBm25(d.text));
  const avgLen = tokenizedDocs.reduce((sum, t) => sum + t.length, 0) / N || 1;
  const df = new Map();
  for (const toks of tokenizedDocs) {
    const uniq = new Set(toks);
    for (const qt of qTokens) {
      if (uniq.has(qt)) df.set(qt, (df.get(qt) || 0) + 1);
    }
  }

  const k1 = 1.2;
  const b = 0.75;
  const scored = docs.map((doc, idx) => {
    const toks = tokenizedDocs[idx];
    const tf = new Map();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0;
    for (const qt of qTokens) {
      const f = tf.get(qt) || 0;
      if (!f) continue;
      const nq = df.get(qt) || 0;
      const idf = Math.log(1 + (N - nq + 0.5) / (nq + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avgLen))));
    }
    return { doc, score, idx };
  });

  const hits = scored
    .filter((s) => s.score > 0)
    .sort((a, bItem) => bItem.score - a.score || String(bItem.doc.date).localeCompare(String(a.doc.date)) || a.idx - bItem.idx)
    .slice(0, Math.min(Math.max(Number(k) || 3, 1), 3));

  if (!hits.length) return { items: [], text: '', estTokens: 0 };

  const tokenCap = Math.min(Math.max(Number(maxTokens) || MAX_LESSON_TOKENS, 1), MAX_LESSON_TOKENS);
  const header = '[BOT-LESSONS] (human-confirmed Top-3 via BM25, <=250 tok)';
  const selected = [];
  const lines = [header];
  for (const h of hits) {
    const cleanText = sanitizeUntrustedText(h.doc.text, MAX_SINGLE_LESSON_CHARS).replace(/[\r\n]+/g, ' ').trim();
    const prefix = `- [${h.doc.id}] `;
    const line = `${prefix}${cleanText}`;
    const candidate = [...lines, line].join('\n');
    if (estimateTokens(candidate) <= tokenCap) {
      lines.push(line);
      selected.push(h.doc);
    } else if (selected.length === 0) {
      let body = cleanText;
      while (body.length > 0 && estimateTokens([...lines, `${prefix}${body}`].join('\n')) > tokenCap) {
        body = body.slice(0, body.length - Math.max(1, Math.ceil((estimateTokens([...lines, `${prefix}${body}`].join('\n')) - tokenCap) * 0.8))).trimEnd();
      }
      if (body.length > 0) {
        lines.push(`${prefix}${body}`);
        selected.push(h.doc);
      }
      break;
    } else {
      break;
    }
  }

  if (!selected.length) return { items: [], text: '', estTokens: 0 };
  const block = lines.join('\n');
  return { items: selected, text: block, estTokens: estimateTokens(block) };
}

/* ==================== Active Mission Squad & Task Bindings ==================== */
function readSquadStore(dataDir) {
  const sPath = squadFilePath(dataDir);
  const raw = readJsonStrict(sPath, null);
  const workspaces = Object.create(null);
  const taskBindings = Object.create(null);
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    if (raw.workspaces && typeof raw.workspaces === 'object' && !Array.isArray(raw.workspaces)) {
      Object.assign(workspaces, raw.workspaces);
    }
    if (raw.taskBindings && typeof raw.taskBindings === 'object' && !Array.isArray(raw.taskBindings)) {
      Object.assign(taskBindings, raw.taskBindings);
    }
  }
  return { version: 1, workspaces, taskBindings };
}

export function getActiveSquad(dataDir, workspace, allBotIds = []) {
  const valid = Array.from(new Set(allBotIds.filter((id) => typeof id === 'string' && SAFE_BOT_ID_RE.test(id))));
  if (!workspace) return valid;
  const store = readSquadStore(dataDir);
  const key = normalizeComparePath(workspace);
  const saved = Object.hasOwn(store.workspaces, key) ? store.workspaces[key] : null;
  if (!Array.isArray(saved)) return valid;
  const validSet = new Set(valid);
  const filtered = Array.from(new Set(saved.filter((id) => validSet.has(id))));
  return filtered.length ? filtered : valid;
}

export function setActiveSquad(dataDir, workspace, botIds = [], allBotIds = []) {
  if (!workspace) throw new Error('Workspace path is required');
  const validSet = new Set(allBotIds);
  const cleanIds = Array.from(
    new Set(
      (Array.isArray(botIds) ? botIds : [])
        .map((x) => (typeof x === 'string' ? x.trim().toLowerCase() : ''))
        .filter((x) => x && validSet.has(x))
    )
  );
  if (!cleanIds.length) {
    throw new Error('At least 1 bot must stay active in the Mission Squad');
  }
  ensureBotsRoot(dataDir);
  const sPath = squadFilePath(dataDir);
  return withFileLock(sPath, () => {
    const store = readSquadStore(dataDir);
    store.workspaces[normalizeComparePath(workspace)] = cleanIds;
    writeJsonAtomic(sPath, store);
    return { ok: true, workspace, activeSquad: cleanIds };
  });
}

export function bindTaskToBot(dataDir, taskId, botId) {
  const tid = typeof taskId === 'string' ? taskId.trim() : '';
  if (!tid || !/^T-[A-F0-9]{4,12}$/i.test(tid)) return { ok: false };
  const id = assertSafeBotId(botId);
  ensureBotsRoot(dataDir);
  const sPath = squadFilePath(dataDir);
  return withFileLock(sPath, () => {
    const store = readSquadStore(dataDir);
    store.taskBindings[tid] = id;
    writeJsonAtomic(sPath, store);
    return { ok: true, taskId: tid, botId: id };
  });
}

export function unbindTask(dataDir, taskId) {
  const tid = typeof taskId === 'string' ? taskId.trim() : '';
  if (!tid || !/^T-[A-F0-9]{4,12}$/i.test(tid)) return;
  const sPath = squadFilePath(dataDir);
  if (!fs.existsSync(sPath)) return;
  withFileLock(sPath, () => {
    if (!fs.existsSync(sPath)) return;
    const store = readSquadStore(dataDir);
    if (Object.hasOwn(store.taskBindings, tid)) {
      delete store.taskBindings[tid];
      writeJsonAtomic(sPath, store);
    }
  });
}

export function getTaskBotBindings(dataDir) {
  return readSquadStore(dataDir).taskBindings;
}

export function getBotWorkspaceOverview(dataDir, workspace, builtinBots = []) {
  const customBots = listCustomBots(dataDir);
  const allBots = [...builtinBots, ...customBots];
  const allBotIds = allBots.map((b) => b.id);
  const activeSquad = getActiveSquad(dataDir, workspace, allBotIds);
  const activeSet = new Set(activeSquad);
  const lessonsSummary = {};
  const enrichedCatalog = allBots.map((b) => {
    let lessonCount = 0;
    let playbook = '';
    try {
      const info = listBotLessons(dataDir, b.id);
      lessonCount = info.count;
      playbook = info.playbook;
    } catch {
      // keep zero defaults if missing
    }
    lessonsSummary[b.id] = { count: lessonCount };
    return {
      ...b,
      inSquad: activeSet.has(b.id),
      lessonCount,
      playbook,
    };
  });
  return {
    customBots,
    botCatalog: enrichedCatalog,
    activeSquad,
    lessonsSummary,
    taskBotBindings: getTaskBotBindings(dataDir),
  };
}
