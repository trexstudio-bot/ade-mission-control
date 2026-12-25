import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MiB hard cap
const MIN_TOKEN_LEN = 24;
const MIN_TOKEN_UNIQUE_CHARS = 6;
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_FAILS = 15;

function sha256Buf(str) {
  return crypto.createHash('sha256').update(String(str ?? ''), 'utf8').digest();
}

export function verifyBearerToken(authHeader, expectedToken) {
  const raw = String(authHeader || '').trim();
  if (!raw.startsWith('Bearer ')) return false;
  const provided = raw.slice('Bearer '.length).trim();
  if (!provided || !expectedToken) return false;
  return crypto.timingSafeEqual(sha256Buf(provided), sha256Buf(expectedToken));
}

export function isLoopbackHost(host) {
  const h = String(host || '').trim().toLowerCase();
  return h === '127.0.0.1' || h === 'localhost' || h === '::1' || h === '[::1]';
}

export function parseHostHeader(hostHeader) {
  const raw = String(hostHeader || '').trim().toLowerCase();
  if (!raw || raw.length > 260) return null;
  if (raw.startsWith('[')) {
    const m = raw.match(/^(\[[0-9a-f:.]+\])(?::(\d{1,5}))?$/i);
    if (!m) return null;
    if (m[2] !== undefined) {
      const p = Number(m[2]);
      if (!Number.isInteger(p) || p < 1 || p > 65535) return null;
    }
    return { hostname: m[1], host: raw };
  }
  const m = raw.match(/^([a-z0-9.-]+)(?::(\d{1,5}))?$/i);
  if (!m || m[1].startsWith('.') || m[1].endsWith('.') || m[1].includes('..')) return null;
  if (m[2] !== undefined) {
    const p = Number(m[2]);
    if (!Number.isInteger(p) || p < 1 || p > 65535) return null;
  }
  return { hostname: m[1], host: raw };
}

function normalizeAllowedHostEntry(entry) {
  const parsed = parseHostHeader(entry);
  return parsed ? parsed.hostname : '';
}

function isAllowedHostHeader(hostHeader, bindHost, allowedHosts) {
  const parsed = parseHostHeader(hostHeader);
  if (!parsed) return false;
  if (isLoopbackHost(parsed.hostname)) return true;
  if (allowedHosts.has(parsed.hostname)) return true;
  if (!isLoopbackHost(bindHost) && parsed.hostname === String(bindHost).toLowerCase()) return true;
  return false;
}

function isAllowedOriginHeader(originHeader, hostHeader, allowedOrigins, isTls = false) {
  if (!originHeader) return { allowed: true, corsOrigin: '' }; // non-browser clients (MCP SDK / curl)
  let parsed;
  try {
    parsed = new URL(originHeader);
  } catch {
    return { allowed: false, corsOrigin: '' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { allowed: false, corsOrigin: '' };
  }
  const normOrigin = parsed.origin.toLowerCase();
  if (allowedOrigins.has(normOrigin)) {
    return { allowed: true, corsOrigin: parsed.origin };
  }
  const expectedProto = isTls ? 'https:' : 'http:';
  const reqHost = String(hostHeader || '').trim().toLowerCase();
  if (reqHost && parsed.protocol === expectedProto && parsed.host.toLowerCase() === reqHost) {
    return { allowed: true, corsOrigin: '' };
  }
  return { allowed: false, corsOrigin: '' };
}

function isJsonContentType(header) {
  const media = String(header || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  return media === 'application/json';
}

function sanitizeFrameAncestors(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return "'self'";
  const tokens = cleaned
    .split(/\s+/)
    .filter((t) => t === "'self'" || t === "'none'" || /^(?:https?|vscode-webview):\/\/[a-z0-9.*:-]+$/i.test(t));
  return tokens.length > 0 ? tokens.join(' ') : "'self'";
}

function setSecurityHeaders(res, { isHtml = false, scriptNonce = '', frameAncestors = "'self'", corsOrigin = '' } = {}) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (frameAncestors === "'self'") {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }
  if (corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Vary', 'Origin');
  }
  if (isHtml) {
    const scriptPolicy = scriptNonce ? `'nonce-${scriptNonce}'` : "'self'";
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'none'; script-src ${scriptPolicy}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors ${frameAncestors}`
    );
  }
}

function sendJson(res, status, obj, extraHeaders = {}) {
  const body = JSON.stringify(obj);
  setSecurityHeaders(res, extraHeaders);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const declaredLen = Number(req.headers['content-length']);
    if (Number.isFinite(declaredLen) && declaredLen > MAX_BODY_BYTES) {
      reject(Object.assign(new Error('請求內容超過 1 MiB 上限'), { statusCode: 413 }));
      return;
    }

    const chunks = [];
    let total = 0;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      req.pause();
      reject(err);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        fail(Object.assign(new Error('請求內容超過 1 MiB 上限'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.once('aborted', () => {
      fail(Object.assign(new Error('連線已中斷'), { statusCode: 400 }));
    });
    req.once('error', (err) => fail(err));
    req.once('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('無效嘅 JSON 請求格式'), { statusCode: 400 }));
      }
    });
  });
}

export function resolveHttpToken({ token, tokenFile } = {}) {
  let resolved = String(token || '').trim();
  if (!resolved && tokenFile) {
    if (process.platform !== 'win32') {
      try {
        const st = fs.statSync(tokenFile);
        if ((st.mode & 0o077) !== 0) {
          console.error(`[ade-mission-control] 警告：tokenFile (${tokenFile}) 權限過寬，建議設為 chmod 600`);
        }
      } catch {
        // readFileSync below will surface ENOENT
      }
    }
    resolved = fs.readFileSync(tokenFile, 'utf8').trim();
  }
  if (!resolved) {
    resolved = String(process.env.ADE_HTTP_TOKEN || '').trim();
  }
  if (!resolved || resolved.length < MIN_TOKEN_LEN) {
    throw new Error(
      `安全攔截：啟動 --http 手機伴侶／遠端 MCP 模式必須提供最少 ${MIN_TOKEN_LEN} 字元嘅 ADE_HTTP_TOKEN（或 --token-file）`
    );
  }
  const uniqueChars = new Set(resolved).size;
  if (uniqueChars < MIN_TOKEN_UNIQUE_CHARS) {
    throw new Error(
      `安全攔截：ADE_HTTP_TOKEN 熵值過低（至少需要 ${MIN_TOKEN_UNIQUE_CHARS} 種不同字元，請用 openssl rand -hex 24 產生）`
    );
  }
  return resolved;
}

export async function startHttpBridge({
  host = '127.0.0.1',
  port = 3847,
  allowRemote = false,
  token,
  tokenFile,
  htmlPath,
  version = '3.2.0',
  allowedToolNames,
  executeTool,
  createMcpServer,
}) {
  const cleanHost = String(host ?? '').trim();
  if (!cleanHost) {
    throw new Error('安全攔截：--host 不可為空（預設請用 127.0.0.1）');
  }
  if (!isLoopbackHost(cleanHost) && !allowRemote) {
    throw new Error(
      `安全攔截：拒絕預設將明文 HTTP 控制平面綁定至非本機介面（${cleanHost}）。請改用 127.0.0.1，或喺前端已套用 TLS 反向代理（如 Tailscale / Cloudflare Tunnel）下顯式加上 --allow-remote`
    );
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`無效嘅埠號（--port 必須為 0–65535 整數）：${port}`);
  }

  const secretToken = resolveHttpToken({ token, tokenFile });
  const allowedHosts = new Set(
    String(process.env.ADE_ALLOWED_HOSTS || '')
      .split(',')
      .map((s) => normalizeAllowedHostEntry(s))
      .filter(Boolean)
  );
  const allowedOrigins = new Set(
    String(process.env.ADE_ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const frameAncestors = sanitizeFrameAncestors(process.env.ADE_FRAME_ANCESTORS);

  // Per-IP failed-auth rate limiter (blocks brute-force on Bearer token)
  const authFailures = new Map();
  function isRateLimited(ip) {
    const now = Date.now();
    const rec = authFailures.get(ip);
    if (!rec || now - rec.windowStart > AUTH_WINDOW_MS) return false;
    return rec.count >= AUTH_MAX_FAILS;
  }
  function recordAuthFailure(ip) {
    const now = Date.now();
    const rec = authFailures.get(ip);
    if (!rec || now - rec.windowStart > AUTH_WINDOW_MS) {
      if (authFailures.size > 2000) authFailures.clear();
      authFailures.set(ip, { count: 1, windowStart: now });
      return;
    }
    rec.count += 1;
  }

  const server = http.createServer(async (req, res) => {
    try {
      const rawUrl = String(req.url || '/');
      if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) {
        sendJson(res, 400, { ok: false, error: '無效嘅請求路徑' });
        return;
      }
      let url;
      try {
        url = new URL(rawUrl, 'http://localhost');
      } catch {
        sendJson(res, 400, { ok: false, error: '無效嘅 URL 格式' });
        return;
      }

      const hostHeader = req.headers.host || '';
      if (!isAllowedHostHeader(hostHeader, cleanHost, allowedHosts)) {
        sendJson(res, 403, { ok: false, error: 'Host 標頭不在允許清單內（防 DNS Rebinding 攔截）' });
        return;
      }

      const method = (req.method || 'GET').toUpperCase();

      // 1. Minimal unauthenticated liveness check (exposes zero workspace/task/token data)
      if (method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, { ok: true, mode: 'ade-http-bridge', version });
        return;
      }

      // 2. Mobile Companion UI HTML (per-response script nonce, zero secrets embedded)
      if (method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
        const rawHtml = fs.readFileSync(htmlPath, 'utf8');
        const scriptNonce = crypto.randomBytes(16).toString('base64');
        const injected = rawHtml
          .replace('</head>', '  <meta name="ade-transport" content="http" />\n</head>')
          .replace('<script type="module">', `<script type="module" nonce="${scriptNonce}">`);
        setSecurityHeaders(res, { isHtml: true, scriptNonce, frameAncestors });
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(injected, 'utf8'),
        });
        res.end(injected);
        return;
      }

      // 3. Authenticated endpoints (/api/tool and /mcp)
      if (url.pathname === '/api/tool' || url.pathname === '/mcp') {
        const originCheck = isAllowedOriginHeader(
          req.headers.origin,
          hostHeader,
          allowedOrigins,
          Boolean(req.socket?.encrypted)
        );
        if (!originCheck.allowed) {
          sendJson(res, 403, { ok: false, error: 'Origin 來源未授權（跨站請求已攔截）' });
          return;
        }

        // CORS preflight ONLY for explicitly allowlisted origins
        if (method === 'OPTIONS') {
          if (!originCheck.corsOrigin) {
            sendJson(res, 403, { ok: false, error: '未授權嘅 CORS Preflight 來源' });
            return;
          }
          setSecurityHeaders(res, { corsOrigin: originCheck.corsOrigin });
          res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept');
          res.setHeader('Access-Control-Max-Age', '600');
          res.writeHead(204);
          res.end();
          return;
        }

        const clientIp = req.socket?.remoteAddress || 'unknown';
        if (isRateLimited(clientIp)) {
          res.setHeader('Retry-After', '60');
          sendJson(res, 429, { ok: false, error: '驗證失敗次數過多，請稍後 60 秒再試' }, { corsOrigin: originCheck.corsOrigin });
          return;
        }

        if (!verifyBearerToken(req.headers.authorization, secretToken)) {
          recordAuthFailure(clientIp);
          res.setHeader('WWW-Authenticate', 'Bearer realm="ade-mission-control"');
          sendJson(res, 401, { ok: false, error: '需要有效嘅 Bearer Token' }, { corsOrigin: originCheck.corsOrigin });
          return;
        }

        if (url.pathname === '/api/tool') {
          if (method !== 'POST') {
            res.setHeader('Allow', 'POST');
            sendJson(res, 405, { ok: false, error: 'Method Not Allowed' }, { corsOrigin: originCheck.corsOrigin });
            return;
          }
          if (!isJsonContentType(req.headers['content-type'])) {
            sendJson(
              res,
              415,
              { ok: false, error: 'Content-Type 必須為 application/json' },
              { corsOrigin: originCheck.corsOrigin }
            );
            return;
          }
          const body = await readJsonBody(req);
          const toolName = String(body?.name || '');
          const toolArgs = body?.arguments && typeof body.arguments === 'object' ? body.arguments : {};
          if (!allowedToolNames.has(toolName)) {
            sendJson(res, 400, { ok: false, error: `未知或不允許嘅工具：${toolName}` }, { corsOrigin: originCheck.corsOrigin });
            return;
          }
          const result = await executeTool(toolName, toolArgs);
          sendJson(res, 200, result, { corsOrigin: originCheck.corsOrigin });
          return;
        }

        // Streamable HTTP MCP endpoint (/mcp) — stateless per request
        if (url.pathname === '/mcp') {
          if (method !== 'POST') {
            res.setHeader('Allow', 'POST');
            sendJson(
              res,
              405,
              { ok: false, error: 'Stateless Streamable HTTP MCP 僅支援 POST /mcp' },
              { corsOrigin: originCheck.corsOrigin }
            );
            return;
          }
          if (!isJsonContentType(req.headers['content-type'])) {
            sendJson(
              res,
              415,
              { ok: false, error: 'Content-Type 必須為 application/json' },
              { corsOrigin: originCheck.corsOrigin }
            );
            return;
          }
          const body = await readJsonBody(req);
          const mcpServer = createMcpServer();
          const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
          const cleanup = () => {
            transport.close().catch(() => {});
            mcpServer.close().catch(() => {});
          };
          res.once('close', cleanup);
          setSecurityHeaders(res, { corsOrigin: originCheck.corsOrigin });
          try {
            await mcpServer.connect(transport);
            await transport.handleRequest(req, res, body);
          } catch (err) {
            cleanup();
            throw err;
          }
          return;
        }
      }

      sendJson(res, 404, { ok: false, error: 'Not Found' });
    } catch (err) {
      const code = Number(err?.statusCode);
      const isClientErr = Number.isInteger(code) && code >= 400 && code < 500;
      if (!isClientErr) {
        console.error('[ade-http-bridge] internal error:', err?.message || err);
      }
      if (!res.headersSent) {
        if (code === 413) res.setHeader('Connection', 'close');
        sendJson(res, isClientErr ? code : 500, {
          ok: false,
          error: isClientErr ? err.message : '伺服器內部錯誤',
        });
      } else {
        res.end();
      }
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, cleanHost, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  return {
    server,
    host: cleanHost,
    port: actualPort,
    url: `http://${cleanHost.includes(':') ? `[${cleanHost}]` : cleanHost}:${actualPort}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}
