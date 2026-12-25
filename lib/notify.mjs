import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';
import { sanitizeUntrustedText } from './security.mjs';

export const ACTION_EVENTS = new Set(['spin_paused', 'loop_paused', 'ready_to_ship']);
export const MAX_WEBHOOK_TIMEOUT_MS = 4000;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'instance-data',
]);

const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.localdomain'];

const EVENT_LABELS = {
  spin_paused: {
    zh: 'Bot 空轉／熔斷已暫停，需要老細解鎖',
    en: 'Spin/Breaker Pause - Action Required',
    severity: 'warning',
    color: 0xef4444,
    ntfyPriority: 'high',
    ntfyTags: 'rotating_light,robot',
    actionRequired: '請於 ADE 指揮台輸入提示並解鎖重啟',
  },
  loop_paused: {
    zh: '自動接力達退回上限，已暫停待老細決策',
    en: 'Autopilot Loop Limit - Boss Required',
    severity: 'warning',
    color: 0xf59e0b,
    ntfyPriority: 'high',
    ntfyTags: 'warning,robot',
    actionRequired: '請檢視紅隊／QA 退回原因並由老細提示解鎖',
  },
  ready_to_ship: {
    zh: '任務已過關待拍板（Ready-to-Ship Draft PR）',
    en: 'Ready to Ship - Draft PR Approval',
    severity: 'info',
    color: 0x22c55e,
    ntfyPriority: 'default',
    ntfyTags: 'white_check_mark,rocket',
    actionRequired: '請於 ADE 指揮台檢視並建立 Draft PR',
  },
};

function ipv4ToInt(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let val = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    val = (val * 256) + n;
  }
  return val >>> 0;
}

function isBlockedIpv4(ip) {
  const num = ipv4ToInt(ip);
  if (num === null) return true;
  const a = (num >>> 24) & 0xff;
  const b = (num >>> 16) & 0xff;
  const c = (num >>> 8) & 0xff;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT / Tailscale)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 88 && c === 99) return true; // 192.88.99.0/24 (6to4 relay)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved + broadcast
  return false;
}

function expandIpv6Groups(rawIp) {
  let ip = String(rawIp || '').trim().toLowerCase();
  const zoneIdx = ip.indexOf('%');
  if (zoneIdx !== -1) ip = ip.slice(0, zoneIdx);

  // Convert trailing embedded IPv4 (e.g. ::ffff:127.0.0.1) into two 16-bit hex groups
  const lastColon = ip.lastIndexOf(':');
  if (lastColon !== -1 && ip.slice(lastColon + 1).includes('.')) {
    const v4Part = ip.slice(lastColon + 1);
    const v4Int = ipv4ToInt(v4Part);
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    ip = `${ip.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = ip.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && missing < 1) return null;

  const full = halves.length === 2 ? [...left, ...Array(missing).fill('0'), ...right] : left;
  if (full.length !== 8) return null;

  const groups = [];
  for (const g of full) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    groups.push(parseInt(g, 16));
  }
  return groups;
}

function isBlockedIpv6(ip) {
  const g = expandIpv6Groups(ip);
  if (!g) return true;

  const isAllZeroPrefix = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0;
  // :: (unspecified) and ::1 (loopback)
  if (isAllZeroPrefix && g[5] === 0 && g[6] === 0 && (g[7] === 0 || g[7] === 1)) return true;

  // ::ffff:0:0/96 (IPv4-mapped IPv6) & ::ffff:0:0:0/96 (IPv4-translated) -> check embedded IPv4
  if (isAllZeroPrefix && g[5] === 0xffff) {
    const embedded = `${(g[6] >>> 8) & 0xff}.${g[6] & 0xff}.${(g[7] >>> 8) & 0xff}.${g[7] & 0xff}`;
    return isBlockedIpv4(embedded);
  }
  if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0xffff && g[5] === 0) {
    const embedded = `${(g[6] >>> 8) & 0xff}.${g[6] & 0xff}.${(g[7] >>> 8) & 0xff}.${g[7] & 0xff}`;
    return isBlockedIpv4(embedded);
  }
  // Deprecated IPv4-compatible ::a.b.c.d
  if (isAllZeroPrefix && g[5] === 0 && (g[6] !== 0 || g[7] > 1)) return true;

  // NAT64 well-known & local-use (64:ff9b::/96, 64:ff9b:1::/48)
  if (g[0] === 0x0064 && g[1] === 0xff9b) return true;
  // 100::/64 (discard)
  if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true;
  // 2001:db8::/32 (documentation), 2001::/32 (Teredo), 2001:2::/48 (benchmark), 2001:10::/28 (ORCHID)
  if (g[0] === 0x2001 && (g[1] === 0x0db8 || g[1] === 0x0000 || g[1] === 0x0002 || (g[1] & 0xfff0) === 0x0010 || (g[1] & 0xfff0) === 0x0020)) {
    return true;
  }
  // 2002::/16 (6to4 embeds arbitrary IPv4)
  if (g[0] === 0x2002) return true;
  // fc00::/7 (Unique Local / private)
  if ((g[0] & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local) and fec0::/10 (Site-local deprecated)
  if ((g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0) return true;
  // ff00::/8 (Multicast)
  if ((g[0] & 0xff00) === 0xff00) return true;

  return false;
}

export function isBlockedIp(rawIp) {
  const ip = String(rawIp || '').trim().replace(/^\[|\]$/g, '');
  const kind = net.isIP(ip);
  if (kind === 4) return isBlockedIpv4(ip);
  if (kind === 6) return isBlockedIpv6(ip);
  return true;
}

export async function validateWebhookUrl(rawUrl, { dnsLookup = dns.lookup } = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty_url' };
  }
  if (/[\r\n\t\0\s]/.test(trimmed)) {
    return { ok: false, reason: 'invalid_url_chars' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'invalid_url' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'https_required' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'credentials_in_url_blocked' };
  }

  const hostBare = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!hostBare) {
    return { ok: false, reason: 'empty_hostname' };
  }

  if (BLOCKED_HOSTNAMES.has(hostBare) || BLOCKED_HOST_SUFFIXES.some((suf) => hostBare.endsWith(suf))) {
    return { ok: false, reason: 'ssrf_blocked_hostname' };
  }

  if (net.isIP(hostBare) !== 0) {
    if (isBlockedIp(hostBare)) {
      return { ok: false, reason: 'ssrf_blocked_ip' };
    }
    return { ok: true, url: parsed, resolvedIps: [hostBare] };
  }

  let records;
  try {
    records = await dnsLookup(hostBare, { all: true, verbatim: true });
  } catch {
    return { ok: false, reason: 'dns_lookup_failed' };
  }

  const ips = (Array.isArray(records) ? records : records ? [records] : [])
    .map((r) => (typeof r === 'string' ? r : r?.address))
    .filter(Boolean);

  if (ips.length === 0) {
    return { ok: false, reason: 'dns_empty' };
  }
  for (const ip of ips) {
    if (isBlockedIp(ip)) {
      return { ok: false, reason: 'ssrf_blocked_resolved_ip' };
    }
  }

  return { ok: true, url: parsed, resolvedIps: ips };
}

export function scrubWebhookText(input, maxLen = 120) {
  // Sanitize BiDi/ANSI/control chars over a wide window FIRST so redaction regexes see full markers before truncation
  let out = sanitizeUntrustedText(String(input ?? ''), 8000);
  // Strip literal configured webhook URL first (covers Slack/ntfy URLs without the word "webhook")
  const envWh = String(process.env.ADE_WEBHOOK_URL || '').trim();
  if (envWh && envWh.length >= 12) {
    out = out.split(envWh).join('[redacted-url]');
  }
  // Strip both closed AND unclosed fenced code blocks + long inline code snippets
  out = out.replace(/```[\s\S]*?(?:```|$)/g, '[code-omitted]');
  out = out.replace(/`[^`]{12,}`/g, '[code-omitted]');
  // Strip both closed AND unclosed PEM private keys
  out = out.replace(/-----BEGIN [A-Z0-9 ]+-----[\s\S]*?(?:-----END [A-Z0-9 ]+-----|$)/g, '[redacted-key]');
  // Strip common tokens, API keys, JWTs, webhook URLs, auth headers, and key=value secrets
  out = out.replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, '[redacted-secret]');
  out = out.replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[redacted-jwt]');
  // Strip webhook URLs, Slack hooks, DB URIs & Telegram bot URLs so secrets never leak into payloads
  out = out.replace(/https?:\/\/[^\s"'`]*(?:webhook|hooks\.slack\.com\/services\/)[^\s"'`]*/gi, '[redacted-url]');
  out = out.replace(/\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp):\/\/[^\s"'`]+/gi, '[redacted-uri]');
  out = out.replace(/https?:\/\/api\.telegram\.org\/bot[^\s"'`]+/gi, '[redacted-url]');
  out = out.replace(/\bbot\d{6,}:[A-Za-z0-9_-]{20,}\b/g, '[redacted-token]');
  out = out.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}\b/gi, '[redacted-auth]');
  out = out.replace(
    /\b(?:[A-Za-z0-9_]*_)?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|webhook[_-]?url|secret|password|passwd|pwd|private[_-]?key|token)\s*[:=]\s*["']?[^\s"',;}{]+["']?/gi,
    '[redacted-credential]'
  );
  out = out.replace(/\b[a-f0-9]{32,}\b/gi, '[redacted-hex]');
  // Strip local filesystem paths (macOS / Linux / Windows)
  out = out.replace(/(?:\/(?:Users|home|private|var|tmp|etc|opt|root)\/[^\s"'`,;)]+|[A-Za-z]:\\[^\s"'`,;)]+)/g, '[local-path]');
  // Collapse whitespace & neutralize Discord @everyone / @here mentions
  out = out.replace(/@(everyone|here)/gi, '@\u200b$1');
  out = out.replace(/\s+/g, ' ').trim();
  if (out.length > maxLen) {
    out = `${out.slice(0, Math.max(1, maxLen - 1))}…`;
  }
  return out;
}

export function detectWebhookFormat(parsedUrl, explicitFormat = '') {
  const override = String(explicitFormat || process.env.ADE_WEBHOOK_FORMAT || '').trim().toLowerCase();
  if (['json', 'discord', 'telegram', 'ntfy'].includes(override)) return override;
  const host = parsedUrl.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  const pathname = parsedUrl.pathname.toLowerCase();
  if (
    (host === 'discord.com' || host === 'discordapp.com' || host.endsWith('.discord.com')) &&
    pathname.includes('/api/webhooks/')
  ) {
    return 'discord';
  }
  if (host === 'api.telegram.org' && pathname.includes('/sendmessage')) {
    return 'telegram';
  }
  if (host === 'ntfy.sh' || host.endsWith('.ntfy.sh')) {
    return 'ntfy';
  }
  return 'json';
}

export function buildSafeActionSummary(input = {}) {
  const event = String(input.event || '').trim();
  if (!ACTION_EVENTS.has(event)) return null;
  const meta = EVENT_LABELS[event];

  const rawWs = String(input.workspaceName || input.workspace || '').trim();
  const wsSegments = rawWs.split(/[/\\]+/).filter(Boolean);
  const wsBase = wsSegments.length > 0 ? wsSegments[wsSegments.length - 1] : 'workspace';
  const workspaceName = scrubWebhookText(wsBase, 48) || 'workspace';
  const taskId = sanitizeUntrustedText(String(input.taskId || ''), 32).replace(/[^A-Za-z0-9_-]/g, '');
  const botRole = scrubWebhookText(input.botRole || 'Bot', 32);
  const title = scrubWebhookText(input.title || 'ADE 任務', 80);
  const reason = scrubWebhookText(input.reason || meta.zh, 110);
  const checklist = sanitizeUntrustedText(String(input.checklist || ''), 16).replace(/[^0-9/]/g, '');
  const autoLoops = sanitizeUntrustedText(String(input.autoLoops || ''), 16).replace(/[^0-9/]/g, '');

  return {
    schema: 'ade.notify.v1',
    event,
    severity: meta.severity,
    workspace: workspaceName,
    taskId,
    botRole,
    title,
    reason,
    checklist,
    autoLoops,
    actionRequired: meta.actionRequired,
    timestamp: new Date().toISOString(),
  };
}

export function formatWebhookRequest(parsedUrl, summary, { format, telegramChatId } = {}) {
  const kind = detectWebhookFormat(parsedUrl, format);
  const meta = EVENT_LABELS[summary.event];
  const headline = `[ADE · ${summary.workspace}] ${meta.zh}`;
  const lines = [
    headline,
    `任務：${summary.taskId ? `${summary.taskId} ` : ''}${summary.title}`,
    `角色：${summary.botRole}${summary.checklist ? ` · 小任務 ${summary.checklist}` : ''}${summary.autoLoops ? ` · 自動輪次 ${summary.autoLoops}` : ''}`,
    `原因：${summary.reason}`,
    `下一步：${summary.actionRequired}`,
  ];
  const textMessage = lines.join('\n');

  if (kind === 'discord') {
    return {
      format: 'discord',
      url: parsedUrl.toString(),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        content: headline,
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: `${summary.taskId ? `${summary.taskId} · ` : ''}${summary.title}`,
            description: summary.reason,
            color: meta.color,
            fields: [
              { name: '專案', value: summary.workspace, inline: true },
              { name: 'Bot', value: summary.botRole, inline: true },
              ...(summary.checklist ? [{ name: '小任務', value: summary.checklist, inline: true }] : []),
              ...(summary.autoLoops ? [{ name: '自動接力', value: summary.autoLoops, inline: true }] : []),
              { name: '需要操作', value: summary.actionRequired, inline: false },
            ],
            timestamp: summary.timestamp,
          },
        ],
      }),
    };
  }

  if (kind === 'telegram') {
    const cleanUrl = new URL(parsedUrl.toString());
    const chatId = String(
      telegramChatId || cleanUrl.searchParams.get('chat_id') || process.env.ADE_TELEGRAM_CHAT_ID || ''
    ).trim();
    cleanUrl.searchParams.delete('chat_id');
    return {
      format: 'telegram',
      url: cleanUrl.toString(),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        ...(chatId ? { chat_id: chatId } : {}),
        text: textMessage,
        disable_web_page_preview: true,
      }),
    };
  }

  if (kind === 'ntfy') {
    const cleanAsciiWs = summary.workspace.replace(/[^\x20-\x7E]/g, '').trim() || 'repo';
    const asciiTitle = `ADE [${cleanAsciiWs}] ${meta.en}`.slice(0, 120);
    return {
      format: 'ntfy',
      url: parsedUrl.toString(),
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        Title: asciiTitle,
        Priority: meta.ntfyPriority,
        Tags: meta.ntfyTags,
      },
      body: textMessage,
    };
  }

  return {
    format: 'json',
    url: parsedUrl.toString(),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(summary),
  };
}

export function isWebhookConfigured(envUrl = process.env.ADE_WEBHOOK_URL) {
  const trimmed = String(envUrl || '').trim();
  if (!trimmed || /[\r\n\t\0\s]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const hostBare = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
    if (!hostBare || BLOCKED_HOSTNAMES.has(hostBare) || BLOCKED_HOST_SUFFIXES.some((s) => hostBare.endsWith(s))) {
      return false;
    }
    if (net.isIP(hostBare) !== 0 && isBlockedIp(hostBare)) return false;
    return true;
  } catch {
    return false;
  }
}

export function postPinnedHttps(reqSpec, pinnedIp, timeoutMs, { requestImpl = https.request } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(reqSpec.url);
    const family = net.isIP(pinnedIp) || 4;
    const bodyBuf = Buffer.from(reqSpec.body || '', 'utf8');
    let settled = false;

    const finish = (err, resObj) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else resolve(resObj);
    };

    const sniHost = target.hostname.replace(/^\[|\]$/g, '').replace(/\.+$/, '');
    const req = requestImpl(
      {
        protocol: 'https:',
        hostname: target.hostname,
        port: target.port ? Number(target.port) : 443,
        path: `${target.pathname}${target.search}`,
        method: 'POST',
        ...(net.isIP(sniHost) ? {} : { servername: sniHost }),
        headers: {
          ...reqSpec.headers,
          Host: target.host,
          'Content-Length': String(bodyBuf.length),
        },
        lookup: (_hostname, lookupOpts, cb) => {
          if (typeof lookupOpts === 'function') {
            lookupOpts(null, pinnedIp, family);
            return;
          }
          if (lookupOpts && lookupOpts.all) {
            cb(null, [{ address: pinnedIp, family }]);
          } else {
            cb(null, pinnedIp, family);
          }
        },
      },
      (res) => {
        const status = Number(res?.statusCode) || 0;
        res.resume(); // drain response cleanly without storing untrusted body
        if (status >= 300 && status < 400) {
          finish(null, { ok: false, status, reason: 'redirect_blocked' });
          return;
        }
        finish(null, { ok: status >= 200 && status < 300, status });
      }
    );

    const timer = setTimeout(() => {
      const err = new Error('timeout');
      err.name = 'AbortError';
      req.destroy(err);
      finish(err);
    }, timeoutMs);

    req.once('error', (err) => finish(err));
    req.end(bodyBuf);
  });
}

export async function notifyActionEvent(payload, opts = {}) {
  try {
    const summary = buildSafeActionSummary(payload);
    if (!summary) {
      return { ok: false, skipped: true, reason: 'non_actionable_event' };
    }

    const rawUrl = opts.webhookUrl !== undefined ? opts.webhookUrl : process.env.ADE_WEBHOOK_URL;
    if (!String(rawUrl || '').trim()) {
      return { ok: false, skipped: true, reason: 'webhook_not_configured' };
    }

    const check = await validateWebhookUrl(rawUrl, { dnsLookup: opts.dnsLookup });
    if (!check.ok) {
      return { ok: false, skipped: true, reason: check.reason };
    }

    const reqSpec = formatWebhookRequest(check.url, summary, {
      format: opts.format,
      telegramChatId: opts.telegramChatId,
    });

    const timeoutMs = Math.min(Math.max(Number(opts.timeoutMs) || MAX_WEBHOOK_TIMEOUT_MS, 200), MAX_WEBHOOK_TIMEOUT_MS);

    // Default production path: pin the DNS-verified IP in node:https (eliminates DNS Rebinding TOCTOU + blocks redirects)
    if (!opts.fetchImpl) {
      const pinnedIp = check.resolvedIps[0];
      const res = await postPinnedHttps(reqSpec, pinnedIp, timeoutMs, { requestImpl: opts.httpsRequestImpl });
      return {
        ok: Boolean(res.ok),
        status: Number(res.status) || 0,
        format: reqSpec.format,
        event: summary.event,
        ...(res.reason ? { reason: res.reason } : {}),
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await opts.fetchImpl(reqSpec.url, {
        method: 'POST',
        headers: reqSpec.headers,
        body: reqSpec.body,
        redirect: 'error',
        signal: controller.signal,
      });
      try {
        await res.body?.cancel?.();
      } catch {
        // ignore
      }
      return {
        ok: Boolean(res?.ok),
        status: Number(res?.status) || 0,
        format: reqSpec.format,
        event: summary.event,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    const isAbort = err?.name === 'AbortError' || err?.name === 'TimeoutError';
    return {
      ok: false,
      skipped: false,
      reason: isAbort ? 'timeout' : 'network_error',
    };
  }
}

export function fireActionNotification(payload, opts = {}) {
  if (!ACTION_EVENTS.has(String(payload?.event || ''))) return;
  const rawUrl = opts.webhookUrl !== undefined ? opts.webhookUrl : process.env.ADE_WEBHOOK_URL;
  if (!String(rawUrl || '').trim()) return;
  Promise.resolve()
    .then(() => notifyActionEvent(payload, opts))
    .catch(() => {});
}
