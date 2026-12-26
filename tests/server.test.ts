import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import sharp from 'sharp';
import { createApp } from '../server/app.ts';
import { openStore, allow } from '../server/storage.ts';
import { randomBytes } from 'node:crypto';
import { Pool } from 'pg';

const testUrl = process.env.TEST_DATABASE_URL;
async function isolated(t: TestContext) {
  if (!testUrl) return { path: ':memory:' };
  if (!new URL(testUrl).pathname.endsWith('_test')) throw Error('Use a dedicated _test database');
  const admin = new Pool({ connectionString: testUrl });
  const schema = 'test_' + randomBytes(12).toString('hex');
  await admin.query('CREATE SCHEMA ' + schema);
  t.after(async () => {
    try {
      await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
    } finally {
      await admin.end();
    }
  });
  return { url: testUrl, schema };
}
import { extract } from '../server/gemini.ts';
import { workload } from './fixtures.ts';
const line = { ...workload, label: 'Private Person', modelId: 'gpt-6.2-sol', inferred: ['inputTokens'] };
const success = (data: unknown) =>
  Response.json({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(data) }] } }],
  });
const simulated: typeof fetch = async () => success({ lines: [line] });
async function setup(t: TestContext, env: Record<string, string> = {}, send: typeof fetch = simulated) {
  const db = await openStore(await isolated(t));
  const app = createApp(db, env, send);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(async () => {
    app.close();
    await db.close();
  });
  const addr = app.address();
  assert.ok(addr && typeof addr === 'object');
  const url = 'http://127.0.0.1:' + addr.port;
  const post = (path: string, data: unknown, ip = '127.0.0.1') =>
    fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(data),
    });
  return { db, post, url };
}

test('Gemini accepts structured rows and rejects malformed, oversized and interrupted output', async () => {
  const result = await extract('Our text', 'test', simulated);
  assert.deepEqual(result.lines[0]?.inferred, ['inputTokens']);
  for (const bad of [{ modelId: 'made-up' }, { inputTokens: 64001 }, { batchableShare: 15 }]) {
    await assert.rejects(extract('T', 'test', async () => success({ lines: [{ ...line, ...bad }] })));
  }
  await assert.rejects(
    extract('T', 'test', async () => Response.json({ candidates: [{ finishReason: 'MAX_TOKENS' }] })),
  );
});

test('AI off, invalid length and provider failure return actionable errors', async (t) => {
  const { post } = await setup(t);
  assert.equal((await post('intake', { description: 'My workload' })).status, 503);
  assert.equal((await post('intake', { description: 'a'.repeat(4001) })).status, 400);
  const failure = await setup(t, { GEMINI_API_KEY: 'test' }, async () => {
    throw new Error('Provider private detail');
  });
  const result = await failure.post('intake', { description: 'text' });
  assert.equal(result.status, 502);
  assert.doesNotMatch(await result.text(), /private detail/);
});

test('concurrent intake requests respect the global daily cap across clients', async (t) => {
  let calls = 0;
  const { post } = await setup(t, { GEMINI_API_KEY: 'test', TRUST_PROXY: '1' }, async () => {
    calls++;
    return success({ lines: [line] });
  });
  const requests = await Promise.all(
    Array.from({ length: 14 }, (_, i) => post('intake', { description: 'test' }, '192.0.2.' + (i + 1))),
  );
  assert.equal(calls, 10);
  assert.equal(requests.filter((r) => r.status === 429).length, 4);
  assert.equal(requests.filter((r) => r.status === 200).length, 10);
});
test('reservations expire on the next UTC day', async (t) => {
  const db = await openStore(await isolated(t));
  try {
    assert.equal(await allow(db, 'budget', 1, 86400, 0), true);
    assert.equal(await allow(db, 'budget', 1, 86400, 86399999), false);
    assert.equal(await allow(db, 'budget', 1, 86400, 86400000), true);
  } finally {
    await db.close();
  }
});

test('spoofed forwarded addresses cannot bypass direct per-IP limits on intake and leads', async (t) => {
  const { post } = await setup(t);
  for (const path of ['intake', 'leads']) {
    for (let i = 0; i < 3; i++) await post(path, {}, '192.0.2.' + i);
    assert.equal((await post(path, {}, '192.0.2.100')).status, 429);
  }
});

test('report is recomputed, redacted, shareable and linked from a simulated transactional email', async (t) => {
  let sent = '';
  const { post, db, url } = await setup(
    t,
    { EMAIL_FROM: 'sender@example.org', RESEND_API_KEY: 'test' },
    async (_, init) => {
      sent = String(init?.body);
      return Response.json({ id: 'accepted' });
    },
  );
  const report = await post('reports', {
    lines: [line],
    company: 'Acme',
    email: 'user@example.org',
    savings: 123456,
  });
  assert.equal(report.status, 201);
  const { id } = await report.json();
  assert.match(id, /^[0-9a-f]{32}$/);
  const lead = await post('leads', {
    report: id,
    email: 'user@example.org',
    company: 'Acme',
    role: 'CTO',
    band: '100+',
    intent: 'call',
  });
  assert.equal(lead.status, 201);
  assert.ok(sent.includes('/r/' + id));
  assert.equal((await db.one('SELECT delivered FROM leads'))?.delivered, 1);
  const html = await (await fetch(url + '/r/' + id)).text();
  assert.doesNotMatch(html, /Acme|user@example|Private Person|123456|CTO/);
  assert.match(html, /GPT-6.2 Sol/);
  assert.match(html, /\$400\.00/);
  assert.match(html, /How we calculated this/);
  assert.match(html, /Current list cost/);
  assert.doesNotMatch(
    String((await db.one('SELECT snapshot FROM reports'))?.snapshot),
    /Private Person|Acme|user@example/,
  );
  assert.deepEqual(
    await db.one('SELECT email,company,role,band,intent FROM leads').then((row) => ({ ...row })),
    {
      email: 'user@example.org',
      company: 'Acme',
      role: 'CTO',
      band: '100+',
      intent: 'call',
    },
  );
  assert.match(html, /og:image/);
  assert.match(html, /summary_large_image/);
  const image = await fetch(url + '/r/' + id + '.png');
  assert.equal(image.headers.get('content-type'), 'image/png');
  const meta = await sharp(Buffer.from(await image.arrayBuffer())).metadata();
  assert.deepEqual([meta.width, meta.height], [1200, 630]);
  assert.equal((await fetch(url + '/.env')).status, 404);
});

test('email rejection is surfaced without claiming delivery and invalid reports cannot be emailed', async (t) => {
  const { post, db } = await setup(
    t,
    { EMAIL_FROM: 'sender@example.org', RESEND_API_KEY: 'test' },
    async () => new Response(null, { status: 403 }),
  );
  const lead = { email: 'user@example.org', intent: 'report', report: 'a'.repeat(32) };
  assert.equal((await post('leads', lead)).status, 400);
  const { id } = await (await post('reports', { lines: [line] })).json();
  assert.equal((await post('leads', { ...lead, report: id })).status, 502);
  assert.equal((await db.one('SELECT delivered FROM leads'))?.delivered, 0);
});

test(
  'two PostgreSQL pools share the client salt and reserve exactly ten slots under contention',
  { skip: !testUrl },
  async (t) => {
    const options = await isolated(t);
    const a = await openStore(options);
    const b = await openStore(options);
    try {
      assert.equal(a.salt, b.salt);
      const accepted = await Promise.all(
        Array.from({ length: 80 }, (_, i) => allow(i % 2 ? a : b, 'gemini', 10, 86400, 123)),
      );
      assert.equal(accepted.filter(Boolean).length, 10);
    } finally {
      await Promise.all([a.close(), b.close()]);
    }
    const restarted = await openStore(options);
    try {
      assert.equal(await allow(restarted, 'gemini', 10, 86400, 124), false);
      assert.equal(await allow(restarted, 'gemini', 10, 86400, 86400000), true);
    } finally {
      await restarted.close();
    }
  },
);

test('percentage example separates delay-tolerant requests and repeated tokens before comparison', async () => {
  const input = 'Classify tickets. 15% can wait and half the input repeats.';
  const result = await extract(input, 'test', async (_, init) => {
    const request = JSON.parse(String(init?.body));
    assert.equal(request.contents[0].parts[0].text, input);
    assert.match(request.systemInstruction.parts[0].text, /batchableShare 0.15 and repeatedPrefixShare 0.5/);
    assert.equal(request.generationConfig.responseJsonSchema.properties.lines.maxItems, 10);
    return success({ lines: [{ ...line, batchableShare: 0.15, repeatedPrefixShare: 0.5 }] });
  });
  assert.equal(result.lines[0]?.batchableShare, 0.15);
  assert.equal(result.lines[0]?.repeatedPrefixShare, 0.5);
  await assert.rejects(
    extract(input, 'test', async () => success({ lines: [{ ...line, batchableShare: 15 }] })),
  );
});

test('report endpoint enforces editor limits even when bypassing the browser', async (t) => {
  const { post } = await setup(t);
  for (const bad of [{ inputTokens: 64001 }, { outputTokens: 8193 }]) {
    assert.equal((await post('reports', { lines: [{ ...line, ...bad }] })).status, 400);
  }
});

test('health probe checks storage without exposing settings or spending a reservation', async (t) => {
  const { db, url } = await setup(t, { GEMINI_API_KEY: 'fixture' });
  const probe = await fetch(url + '/healthz');
  assert.equal(probe.status, 200);
  assert.deepEqual(await probe.json(), { ok: true });
  assert.equal(await db.one('SELECT 1 FROM limits'), undefined);
  t.mock.method(db, 'one', async () => {
    throw Error('private connection details');
  });
  const failure = await fetch(url + '/healthz');
  assert.equal(failure.status, 503);
  assert.doesNotMatch(await failure.text(), /private connection details/);
});

const mailConfig = {
  PUBLIC_URL: 'https://example.org',
  BREVO_API_KEY: 'brevo-test',
  BREVO_FROM: 'sender@example.org',
  EMAIL_FROM: 'other@example.org',
  RESEND_API_KEY: 'resend-test',
};

test('Brevo receives only the sender, recipient and public report message', async (t) => {
  const calls: Parameters<typeof fetch>[] = [];
  const { post, db } = await setup(t, mailConfig, async (...args) => {
    calls.push(args);
    return Response.json({ messageId: 'accepted' }, { status: 201 });
  });
  const { id } = await (await post('reports', { lines: [line] })).json();
  const email = 'user@example.org';
  const result = await post('leads', { report: id, email, company: 'Private', role: 'CTO', intent: 'call' });
  assert.equal(result.status, 201);
  assert.equal(calls.length, 1);
  const [url, options] = calls[0]!;
  assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(options?.method, 'POST');
  assert.equal(options?.redirect, 'error');
  const headers = new Headers(options?.headers);
  assert.equal(headers.get('api-key'), mailConfig.BREVO_API_KEY);
  assert.equal(headers.has('authorization'), false);
  assert.deepEqual(JSON.parse(String(options?.body)), {
    sender: { name: 'SpendLens', email: mailConfig.BREVO_FROM },
    to: [{ email }],
    subject: 'Your SpendLens report',
    textContent:
      'View your cost estimate at https://example.org/r/' +
      id +
      '\nAnyone with this link can view the model and usage figures.',
  });
  assert.equal((await db.one('SELECT delivered FROM leads'))?.delivered, 1);
});

test('Brevo errors and missing receipts leave the lead unconfirmed without retrying through Resend', async (t) => {
  const calls: string[] = [];
  const { post, db } = await setup(t, mailConfig, async (url) => {
    calls.push(String(url));
    if (calls.length === 1) return Response.json({ message: 'private error' }, { status: 403 });
    if (calls.length === 2) throw Error('private error');
    return Response.json({}, { status: 201 });
  });
  const { id } = await (await post('reports', { lines: [line] })).json();
  for (let i = 0; i < 3; i++) {
    const result = await post('leads', { report: id, email: 'user' + i + '@example.org', intent: 'report' });
    assert.equal(result.status, 502);
    assert.doesNotMatch(await result.text(), /private error/);
  }
  assert.deepEqual(calls, Array(3).fill('https://api.brevo.com/v3/smtp/email'));
  assert.equal(Number((await db.one('SELECT count(*) AS n FROM leads WHERE delivered=0'))?.n), 3);
});

test('incomplete Brevo settings disable delivery even with Resend configured', async (t) => {
  const { post, db } = await setup(t, { ...mailConfig, BREVO_FROM: '' });
  const { id } = await (await post('reports', { lines: [line] })).json();
  assert.equal(
    (await post('leads', { report: id, email: 'user@example.org', intent: 'report' })).status,
    503,
  );
  assert.equal(await db.one('SELECT 1 FROM leads'), undefined);
});
