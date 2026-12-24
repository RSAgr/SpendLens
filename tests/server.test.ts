import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import sharp from 'sharp';
import { createApp, openStore, allow } from '../server/app.ts';
import { extract } from '../server/gemini.ts';
import { workload } from './fixtures.ts';
const line = { ...workload, label: 'Private Person', modelId: 'gpt-6.2-sol', inferred: ['inputTokens'] };
const success = (data: unknown) =>
  Response.json({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(data) }] } }],
  });
const simulated: typeof fetch = async () => success({ lines: [line] });
async function setup(t: TestContext, env: Record<string, string> = {}, send: typeof fetch = simulated) {
  const db = openStore(':memory:');
  const app = createApp(db, env, send);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => {
    app.close();
    db.close();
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
test('reservations expire on the next UTC day', () => {
  const db = openStore(':memory:');
  try {
    assert.equal(allow(db, 'budget', 1, 86400, 0), true);
    assert.equal(allow(db, 'budget', 1, 86400, 86399999), false);
    assert.equal(allow(db, 'budget', 1, 86400, 86400000), true);
  } finally {
    db.close();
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
  assert.equal(db.prepare('SELECT delivered FROM leads').get()?.delivered, 1);
  const html = await (await fetch(url + '/r/' + id)).text();
  assert.doesNotMatch(html, /Acme|user@example|Private Person|123456|CTO/);
  assert.match(html, /GPT-6.2 Sol/);
  assert.match(html, /\$400\.00/);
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
  assert.equal(db.prepare('SELECT delivered FROM leads').get()?.delivered, 0);
});
