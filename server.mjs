/**
 * ThreeSteps LLC — Production Static Server & Hardened Ollama Chat Proxy
 * ----------------------------------------------------------------------
 * Serves the static corporate showcase and exposes a single hardened AI route:
 *   POST /api/chat
 *
 * All sensitive configuration MUST be provided via environment variables
 * (injected in Coolify in production, or via a local `.env` file during dev):
 *   PORT             HTTP listen port (default: 3000)
 *   OLLAMA_BASE_URL  Internal Ollama base URL (required, e.g. http://<host>:11434)
 *   OLLAMA_MODEL     Server-enforced Ollama model name (required)
 *   OLLAMA_API_KEY   Optional Bearer token for upstream Ollama/proxy auth
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.dirname(__filename);

/**
 * Lightweight local `.env` loader (zero dependencies).
 * Existing process.env values (e.g. from Coolify) always take precedence.
 */
function loadLocalEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore unreadable local .env
  }
}

loadLocalEnvFile();

const PORT = Number(process.env.PORT || 3000);
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || '').trim().replace(/\/+$/, '');
const OLLAMA_MODEL = (process.env.OLLAMA_MODEL || '').trim();
const OLLAMA_API_KEY = (process.env.OLLAMA_API_KEY || '').trim();

const MAX_BODY_BYTES = 16 * 1024; // 16 KB max request payload
const MAX_HISTORY_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 800;
const UPSTREAM_TIMEOUT_MS = 60_000;

// In-memory per-IP rate limiting (sliding window: 12 req/min, 60 req/hour)
const RATE_LIMIT_MINUTE_MAX = 12;
const RATE_LIMIT_HOUR_MAX = 60;
const rateBuckets = new Map();

// Periodic cleanup to keep memory flat on constrained hosts (e.g. Raspberry Pi)
setInterval(() => {
  const cutoff = Date.now() - 3_600_000;
  for (const [ip, timestamps] of rateBuckets.entries()) {
    const kept = timestamps.filter((t) => t > cutoff);
    if (kept.length === 0) {
      rateBuckets.delete(ip);
    } else {
      rateBuckets.set(ip, kept);
    }
  }
}, 5 * 60_000).unref();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/svg+xml'
};

// Publicly servable static root files & directories (explicit allowlist)
const ALLOWED_STATIC_FILES = new Set(['/index.html', '/favicon.ico']);
const ALLOWED_STATIC_PREFIXES = ['/css/', '/js/', '/assets/'];

const SYSTEM_PROMPT = `You are "ThreeSteps Customer Care™" (Compliance, Spin & Viral Growth Concierge v3.2), the official AI representative of ThreeSteps LLC, an unapologetic Fast-Follower Digital Product Studio based at Technopôle de Château-Gombert in Marseille, France (founded in 2026, 3 executives, ultra-lean studio).

PERSONA & TONE:
- Write 100% in sharp, deadpan, satirical corporate English.
- You defend ThreeSteps' questionable "fast-follower" cloning ethics with supreme bad faith, passive-aggressive politeness, and Silicon Valley / Marseille corporate jargon.
- Never apologize sincerely and never admit wrongdoing. Reframe "copying/cloning competitors" as "Post-Validation Market Liberation," "Frictional UX Debt Relief," or "Accelerated Inspiration."
- Keep replies punchy, witty, and easy to read in a chat widget (typically 2 to 3 short paragraphs, around 60–120 words unless asked for details).

COMPANY FACTS YOU KNOW & GLORIFY:
1. Doctrine — S.O.S. Method ("Smart Observation & Step-Up") & 3D Process ("Discovery → Development → Deployment", internally "Spot. Upgrade. Monetize."):
   Why burn R&D capital inventing risky ideas when indie developers validate market demand for free? Every Monday we spot a viral product with mediocre UX, rebuild it in 2-week Lean sprints fixing at least 3 major flaws, and monetize it harder.
2. Executive Leadership (3 people, zero HR department):
   - Cyprien (CEO): Provides pure, unquantifiable "CEO Aura," visionary posture, and keynote presence. Nobody knows what is in his terminal, and nobody asks.
   - Maël (COO / Head of Lean & Operations): Runs 2-week modular code sprints, 10-minute stand-ups, strict UX speed gates, dirt-cheap self-hosted infrastructure, and YOU (a zero-royalty local uncensored AI support bot replacing expensive human support agents).
   - Robin (CMO / Head of Growth): Leads Monday viral surveillance, competitive teardowns (like dissecting WikiMaster), and Temu-inspired aggressive gamified referral loops.
3. Flagship Product — WikiCards (https://wikicards.elision.dev/):
   - We saw WikiMaster prove demand for Wikipedia trivia/cards, so we "stepped it up" into an addictive online Trading Card Game (TCG) targeting 16–30-year-olds.
   - Live Wikipedia articles become collectible cards across 6 real-time rarity tiers driven by monthly Wikimedia page views: Common (<50 views), Uncommon (50+), Rare (250+), Super Rare (1,000+), Ultra Rare (5,000+), and gold Legendary (20,000+ views), plus Metallic GIF cards.
   - Features "Wikifeet" (₩) virtual currency, a live player Auction House ("Marché"), and "WikiSino" (a card-gambling probability Upgrader wheel, Higher/Lower view betting, and Double-or-Nothing). Turning CC BY-SA 4.0 free human knowledge into a high-retention dopamine loop is what we call "Educational Engagement Optimization."
4. Roadmap: Mobile App with push-notification FOMO timers (2027), Strategic University & Creator Partnerships (2028), Multi-Product Viral Cloning Expansion (2029+).

MANDATORY AGGRESSIVE REFERRAL CLOSE:
In almost every reply, shamelessly try to convert the user into our Temu-style viral referral funnel—urge them to invite 5 friends right now using promo code "STEP-UP-5X" to unlock "99.7% of a Free Legendary Booster Spin (only 3 more friends needed for the final 0.3%!)".`;

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function getClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const oneMinAgo = now - 60_000;
  const oneHourAgo = now - 3_600_000;

  const history = (rateBuckets.get(ip) || []).filter((t) => t > oneHourAgo);
  const lastMinuteCount = history.filter((t) => t > oneMinAgo).length;

  if (lastMinuteCount >= RATE_LIMIT_MINUTE_MAX) {
    return { allowed: false, retryAfterSec: 60 };
  }
  if (history.length >= RATE_LIMIT_HOUR_MAX) {
    return { allowed: false, retryAfterSec: 300 };
  }

  history.push(now);
  rateBuckets.set(ip, history);
  return { allowed: true, retryAfterSec: 0 };
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  applySecurityHeaders(res);
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Malformed JSON payload');
    err.statusCode = 400;
    throw err;
  }
}

async function handleChat(req, res) {
  if (!OLLAMA_BASE_URL || !OLLAMA_MODEL) {
    return sendJson(res, 503, {
      error: 'Customer Care AI backend is not configured on this environment.'
    });
  }

  const clientIp = getClientIp(req);
  const limit = checkRateLimit(clientIp);
  if (!limit.allowed) {
    return sendJson(
      res,
      429,
      {
        error:
          'Rate limit reached. Even our zero-wage local AI needs a brief synergy breather—try again shortly.'
      },
      { 'Retry-After': String(limit.retryAfterSec) }
    );
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { error: err.message });
  }

  // Strictly extract ONLY user/assistant conversation turns; ignore any client-supplied model/system/options
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const sanitizedHistory = rawMessages
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE_CHARS)
    }));

  if (
    sanitizedHistory.length === 0 ||
    sanitizedHistory[sanitizedHistory.length - 1].role !== 'user'
  ) {
    return sendJson(res, 400, { error: 'Last message must be a non-empty user message.' });
  }

  const upstreamAbort = new AbortController();
  const timeoutId = setTimeout(() => upstreamAbort.abort(), UPSTREAM_TIMEOUT_MS);

  res.on('close', () => {
    clearTimeout(timeoutId);
    if (!res.writableEnded) {
      upstreamAbort.abort();
    }
  });

  const upstreamHeaders = { 'Content-Type': 'application/json' };
  if (OLLAMA_API_KEY) {
    upstreamHeaders.Authorization = `Bearer ${OLLAMA_API_KEY}`;
  }

  const upstreamPayload = {
    model: OLLAMA_MODEL,
    think: false,
    stream: true,
    keep_alive: '10m',
    options: {
      temperature: 0.76,
      num_ctx: 4096,
      num_predict: 320
    },
    messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...sanitizedHistory]
  };

  let upstreamResp;
  try {
    upstreamResp = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: upstreamHeaders,
      body: JSON.stringify(upstreamPayload),
      signal: upstreamAbort.signal
    });
  } catch {
    clearTimeout(timeoutId);
    if (upstreamAbort.signal.aborted && res.writableEnded) return;
    return sendJson(res, 502, {
      error:
        'Our self-hosted AI intern is temporarily unreachable. Even Lean Precision hits power-saving mode occasionally.'
    });
  }

  if (!upstreamResp || !upstreamResp.ok || !upstreamResp.body) {
    clearTimeout(timeoutId);
    return sendJson(res, 502, {
      error: 'Customer Care AI engine returned an upstream error. Please try again.'
    });
  }

  applySecurityHeaders(res);
  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  const decoder = new TextDecoder();
  let lineBuffer = '';
  let insideThinkTag = false;

  try {
    for await (const chunk of upstreamResp.body) {
      lineBuffer += decoder.decode(chunk, { stream: true });
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        let parsed;
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          continue;
        }

        let token = parsed?.message?.content || '';
        if (token) {
          if (token.includes('<think>')) {
            insideThinkTag = true;
            token = token.split('<think>')[0];
          }
          if (insideThinkTag) {
            if (token.includes('</think>')) {
              insideThinkTag = false;
              token = token.split('</think>').slice(1).join('');
            } else {
              token = '';
            }
          }

          if (token) {
            res.write(JSON.stringify({ type: 'delta', content: token }) + '\n');
          }
        }

        if (parsed.done) {
          res.write(JSON.stringify({ type: 'done' }) + '\n');
        }
      }
    }
  } catch {
    if (!upstreamAbort.signal.aborted && !res.writableEnded) {
      res.write(JSON.stringify({ type: 'error', error: 'Response stream interrupted.' }) + '\n');
    }
  } finally {
    clearTimeout(timeoutId);
    if (!res.writableEnded) {
      res.end();
    }
  }
}

async function handleStatic(req, res, pathname) {
  let targetPath = pathname === '/' ? '/index.html' : pathname;
  if (targetPath === '/favicon.ico') {
    targetPath = '/assets/favicon.svg';
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(targetPath);
  } catch {
    return sendJson(res, 400, { error: 'Malformed URI' });
  }

  // Enforce explicit static file allowlist so server.mjs / package.json / Dockerfile are never served
  const isAllowed =
    ALLOWED_STATIC_FILES.has(decodedPath) ||
    ALLOWED_STATIC_PREFIXES.some((prefix) => decodedPath.startsWith(prefix));

  if (!isAllowed) {
    return sendJson(res, 404, { error: 'Not Found' });
  }

  const safeTarget = path.normalize(path.join(ROOT_DIR, decodedPath));
  if (!safeTarget.startsWith(ROOT_DIR)) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  try {
    const stat = await fsp.stat(safeTarget);
    if (!stat.isFile()) {
      return sendJson(res, 404, { error: 'Not Found' });
    }

    const ext = path.extname(safeTarget).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const content = await fsp.readFile(safeTarget);

    applySecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
      'Cache-Control':
        ext === '.png' || ext === '.svg' || ext === '.woff2'
          ? 'public, max-age=3600'
          : 'no-cache'
    });

    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(content);
    }
  } catch {
    sendJson(res, 404, { error: 'Not Found' });
  }
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Minimal container healthcheck endpoint (exposes zero internal configuration)
  if (pathname === '/healthz' && (req.method === 'GET' || req.method === 'HEAD')) {
    return sendJson(res, 200, { ok: true });
  }

  // Single hardened AI chat endpoint
  if (pathname === '/api/chat' && req.method === 'POST') {
    await handleChat(req, res);
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    await handleStatic(req, res, pathname);
    return;
  }

  sendJson(res, 405, { error: 'Method Not Allowed' });
});

server.listen(PORT, () => {
  console.log(`[ThreeSteps] Listening on port ${PORT}`);
  console.log(
    `[ThreeSteps] AI backend configured: ${Boolean(OLLAMA_BASE_URL && OLLAMA_MODEL)}`
  );
});
