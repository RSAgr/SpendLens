import { createServer, type IncomingMessage } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { catalog, checked } from '../src/catalog.ts';
import { optimizeWorkload } from '../src/engine.ts';
import { MAX_INTAKE_CHARACTERS, validateIntake } from '../src/intake.ts';
import { extract } from './gemini.ts';

const assets = new Map(
  Object.entries({
    '/': 'text/html',
    '/editor.js': 'text/javascript',
    '/catalog.js': 'text/javascript',
    '/engine.js': 'text/javascript',
    '/domain.js': 'text/javascript',
    '/intake.js': 'text/javascript',
    '/style.css': 'text/css',
    '/dashboard.js': 'text/javascript',
  }),
);
const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const escapeHtml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const modelName = (id: string) => catalog.find((m) => m.id === id)!.name;
type Config = Record<string, string | undefined>;

export function openStore(path: string) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,n INTEGER NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, snapshot TEXT NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, report TEXT REFERENCES reports(id),
      email TEXT, company TEXT, role TEXT, band TEXT, intent TEXT, delivered INTEGER DEFAULT 0, created INTEGER);
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  db.prepare('INSERT OR IGNORE INTO settings VALUES (?,?)').run('salt', randomBytes(32).toString('hex'));
  return db;
}

// One atomic conditional upsert per counter, shared across all connections.
// Even an interrupted provider request consumes its full reservation.
export function allow(db: DatabaseSync, scope: string, max: number, seconds: number, now = Date.now()) {
  const period = seconds * 1000;
  const bucket = Math.floor(now / period);
  const key = scope + ':' + bucket;
  return (
    db
      .prepare(`INSERT INTO limits VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET n=n+1 WHERE n < ?`)
      .run(key, (bucket + 1) * period, max).changes === 1
  );
}

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 24000) throw Error('Body too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function snapshot(body: unknown) {
  const lines = validateIntake(
    body,
    catalog.map((m) => m.id),
  ).map((row) => row.workload);
  const result = optimizeWorkload(lines, catalog);
  return {
    checked,
    current: result.current,
    optimized: result.beforeCommitment,
    savings: result.current - result.beforeCommitment,
    rows: result.reports.map((r, i) => ({
      model: modelName(r.currentModelId),
      requests: lines[i]!.requests,
      input: lines[i]!.inputTokens,
      output: lines[i]!.outputTokens,
      recommendation: r.qualityUnmet
        ? 'Quality floor unmet'
        : r.allocations.map((a) => Math.round(a.share * 100) + '% ' + modelName(a.modelId)).join(' + '),
      cost: r.current,
      optimized: r.beforeCommitment,
    })),
  };
}
type Snapshot = ReturnType<typeof snapshot>;
function publicPage(s: Snapshot, url: string) {
  const title = escapeHtml(usd(s.savings) + ' estimated monthly savings | SpendLens');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <title>${title}</title><meta property="og:title" content="${title}"><meta property="og:type" content="website">
    <meta property="og:description" content="Model costs, request volumes and estimated savings before commitment.">
    <meta property="og:url" content="${url}"><meta property="og:image" content="${url}.png">
    <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
    <meta name="twitter:image" content="${url}.png"><link rel="stylesheet" href="/style.css"></head>
    <body><header><strong class="brand"><svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="13.5" cy="13.5" r="11"/><path d="m22 22 7 7"/><path d="m8.5 16 4-4 3 2 3-4" stroke="#116C70"/></svg>SpendLens</strong><small>Shared estimate · USD</small></header><main>
    <div class="summary shared"><h1 class="eyebrow">Estimated monthly savings</h1><strong class="headline">${usd(s.savings)}</strong>
    <p>${usd(s.current)} → ${usd(s.optimized)} per month · ${usd(s.savings * 12)} per year saved before commitment.</p></div>
    ${s.rows
      .map(
        (r) => `<article><h2>${escapeHtml(r.model)} → ${escapeHtml(r.recommendation)}</h2>
      <p>${r.requests.toLocaleString('en-US')} requests/month · ${r.input} input and ${r.output} output tokens each</p>
      <strong>${usd(r.cost)} → ${usd(r.optimized)} · Save ${usd(r.cost - r.optimized)}/mo</strong></article>`,
      )
      .join('')}
    <p>Estimated at ${s.checked} rates. Test quality before switching. Figures exclude the hypothetical Meterline discount.</p>
    <a href="/">Compare your own workload →</a></main></body></html>`;
}

async function card(s: Snapshot) {
  const amount = usd(s.savings);
  return sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#103942"/><g font-family="DejaVu Sans, Arial, sans-serif" fill="white">
    <text x="76" y="105" font-size="46" font-weight="bold">SpendLens</text>
    <text x="76" y="235" font-size="34">Potential monthly savings</text>
    <text x="70" y="385" fill="#A1EAD6" font-weight="bold" font-size="${Math.min(138, Math.floor(1450 / amount.length))}">${amount}</text>
    <text x="76" y="540" font-size="31">USD · Before committed capacity · ${s.rows.length} workload(s)</text></g></svg>`),
  )
    .png()
    .toBuffer();
}

export function createApp(db: DatabaseSync, env: Config, send: typeof fetch = fetch) {
  const origin = new URL(env.PUBLIC_URL || 'http://127.0.0.1:8080').origin;
  const salt = db.prepare("SELECT value FROM settings WHERE key='salt'").get()!.value as string;
  return createServer(async (req, res) => {
    const path = req.url?.split('?')[0] || '/';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    const reply = (code: number, body: unknown, type = 'application/json') => {
      res.writeHead(code, {
        'Content-Type': type === 'image/png' ? type : type + '; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    const error = (code: number, message: string) => reply(code, { error: message });
    try {
      if (req.method === 'GET') {
        const type = assets.get(path);
        if (type) return reply(200, readFileSync('out' + (path === '/' ? '/index.html' : path)), type);
        const match = path.match(/^\/r\/([a-f0-9]{32})(\.png)?$/);
        if (!match) return error(404, 'Not found');
        const row = db.prepare('SELECT snapshot FROM reports WHERE id=?').get(match[1]!);
        if (!row) return error(404, 'Unknown report');
        const s = JSON.parse(String(row.snapshot));
        if (match[2]) return reply(200, await card(s), 'image/png');
        return reply(200, publicPage(s, escapeHtml(origin + path)), 'text/html');
      }
      if (req.method !== 'POST' || !['/api/intake', '/api/reports', '/api/leads'].includes(path))
        return error(404, 'Not found');
      if (req.headers.origin && req.headers.origin !== origin) return error(403, 'Wrong origin');
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return error(415, 'Expected JSON');
      const ip =
        env.TRUST_PROXY === '1'
          ? String(req.headers['x-forwarded-for'] || '')
              .split(',')
              .at(-1)!
              .trim()
          : req.socket.remoteAddress;
      if (!ip || !isIP(ip)) return error(400, 'Cannot establish client IP');
      const client = createHmac('sha256', salt).update(ip).digest('hex');
      db.prepare('DELETE FROM limits WHERE expires <= ?').run(Date.now());
      if (!allow(db, path + client, path === '/api/reports' ? 20 : 3, 3600))
        return error(429, 'Hourly limit reached. Try again later.');
      let body: Record<string, unknown>;
      try {
        body = await readBody(req);
      } catch {
        return error(400, 'Check the request size and format.');
      }
      if (!body || typeof body !== 'object') return error(400, 'Missing input');
      if (path === '/api/intake') {
        if (
          typeof body.description !== 'string' ||
          !body.description.trim() ||
          body.description.length > MAX_INTAKE_CHARACTERS
        )
          return error(400, 'Enter 1–4,000 characters.');
        if (!env.GEMINI_API_KEY) return error(503, 'AI intake is off.');
        if (!allow(db, 'gemini', 10, 86400)) return error(429, 'Daily AI budget reached.');
        try {
          return reply(200, await extract(body.description.trim(), env.GEMINI_API_KEY, send));
        } catch {
          return error(502, 'Gemini timed out or could not produce a valid workload.');
        }
      }
      if (path === '/api/reports') {
        let s: Snapshot;
        try {
          s = snapshot(body);
        } catch {
          return error(400, 'Invalid workload. Please review your inputs.');
        }
        const id = randomBytes(16).toString('hex');
        db.prepare('INSERT INTO reports VALUES (?,?,?)').run(id, JSON.stringify(s), Date.now());
        return reply(201, { id, url: origin + '/r/' + id });
      }
      if (!env.RESEND_API_KEY || !env.EMAIL_FROM)
        return error(503, 'Email delivery is off. Copy your public link instead.');
      const { email, company = '', role = '', band = '', intent, report } = body;
      if (
        typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(email) ||
        ![company, role, band].every(
          (v) => typeof v === 'string' && v.length <= 100 && !/[\r\n]/.test(v),
        ) ||
        typeof intent !== 'string' ||
        !['report', 'call', 'alerts'].includes(intent) ||
        typeof report !== 'string' ||
        !/^[a-f0-9]{32}$/.test(report) ||
        !db.prepare('SELECT 1 FROM reports WHERE id=?').get(report)
      )
        return error(400, 'Check your email and report.');
      if (
        typeof company !== 'string' ||
        typeof role !== 'string' ||
        typeof band !== 'string' ||
        typeof intent !== 'string'
      )
        return error(400, 'Check contact details.');
      if (!allow(db, 'email', 75, 86400)) return error(429, 'Daily email limit reached.');
      const lead = db
        .prepare(
          'INSERT INTO leads(report,email,company,role,band,intent,created) VALUES(?,?,?,?,?,?,?)',
        )
        .run(report, email, company, role, band, intent, Date.now());
      const response = await send('https://api.resend.com/emails', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [email],
          subject: 'Your SpendLens report',
          text:
            'View your cost estimate at ' +
            origin +
            '/r/' +
            report +
            '\nAnyone with this link can view the model and usage figures.',
        }),
      }).catch(() => null);
      if (!response?.ok)
        return error(502, 'Request saved, but delivery could not be confirmed. Copy the link instead.');
      db.prepare('UPDATE leads SET delivered=1 WHERE id=?').run(lead.lastInsertRowid);
      return reply(201, { sent: true });
    } catch {
      return error(503, 'Service unavailable. Please try again later.');
    }
  });
}
