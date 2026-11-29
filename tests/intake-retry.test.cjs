require('next/dist/server/node-environment-baseline');
const assert = require('node:assert/strict');
const { timingSafeEqual } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { join } = require('node:path');
const { test } = require('node:test');
const { loadTs } = require('./load-ts.cjs');

const key = 'a3f918c2-a8df-44e8-b42e-aa34e87b379d';
const secret = 'synthetic-worker-token';
const minimum = {
  name: 'QA Example', email: 'qa@example.invalid', requestType: 'question',
  message: 'Synthetic retry regression.\n  Café 東京 — preserve whitespace  ',
};
const post = (body = minimum, attempt = key) => new Request('http://localhost:3010/api/intake/v2', {
  method: 'POST',
  body: JSON.stringify(body),
  headers: { 'Content-Type': 'application/json', ...(attempt === null ? {} : { 'Idempotency-Key': attempt }) },
});

function setup(t) {
  const env = { ...process.env };
  const fetch = global.fetch;
  t.after(() => { process.env = env; global.fetch = fetch; });
  process.env.WORKER_URL = 'https://worker.invalid';
  process.env.WORKER_SECRET = secret;
  delete process.env.LOCAL_INTAKE_URL;
  return loadTs('app/api/intake/v2/route.ts', { 'server-only': {} }).POST;
}

test('v2 rejects unusable keys, invalid fields, honeypots and oversized bodies before forwarding', async (t) => {
  const POST = setup(t);
  global.fetch = () => assert.fail('pre-forward rejection must not reach the Worker');
  for (const header of [null, '', key.toUpperCase(), `${key}, ${key}`, `${key.slice(0, 14)}5${key.slice(15)}`]) {
    const response = await POST(post(minimum, header));
    assert.equal(response.status, 400);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
  for (const body of [{ ...minimum, requestType: 'other' }, { ...minimum, honeypot: 'bot' }, { ...minimum, budgetRange: 'unapproved' }]) {
    assert.equal((await POST(post(body))).status, 400);
  }
  const oversized = new Request('http://localhost:3010/api/intake/v2', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(minimum) + ' '.repeat(32768),
  });
  assert.equal((await POST(oversized)).status, 413);
});

test('v2 never falls back to an older Worker and only reports a verified key conflict', async (t) => {
  const POST = setup(t);
  const upstreams = [
    [404, { ok: false, error: 'not_found' }, 502],
    [409, { ok: false, error: 'other_conflict' }, 502],
    [409, { ok: false, error: 'idempotency_conflict' }, 409],
    [201, { ok: true, reference: 'INCOMPLETE' }, 502],
  ];
  for (const [status, body, expected] of upstreams) {
    let calls = 0;
    global.fetch = async (url, init) => {
      calls++;
      assert.equal(url, 'https://worker.invalid/requests/idempotent');
      assert.equal(init.headers.get('Idempotency-Key'), key);
      assert.equal(init.headers.get('Authorization'), `Bearer ${secret}`);
      return Response.json({ ...body, privateDiagnostic: key }, { status });
    };
    const result = await POST(post());
    assert.equal(result.status, expected);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.equal(calls, 1);
    const failure = await result.json();
    assert.equal(failure.success, false);
    assert.deepEqual(Object.keys(failure).sort(), ['message', 'success']);
    assert.ok(!failure.message.includes(key));
  }
});

test('a lost response after commit replays the same receipt across the actual Next and Worker handlers', async (t) => {
  const POST = setup(t);
  const { default: worker } = await import('../workers/intake-worker/src/worker.js');
  const { sqliteD1 } = await import('../workers/intake-worker/local/sqlite-d1.mjs');
  if (typeof crypto.subtle.timingSafeEqual !== 'function') {
    Object.defineProperty(crypto.subtle, 'timingSafeEqual', {
      value: (left, right) => timingSafeEqual(new Uint8Array(left), new Uint8Array(right)),
    });
  }
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('PRAGMA foreign_keys = ON;');
  for (const file of ['migrations/0001_create_requests.sql', 'migrations/0002_intake_idempotency.sql', 'local/0002_notifications.sql', 'local/0003_calendly.sql']) {
    db.exec(readFileSync(join(__dirname, '../workers/intake-worker', file), 'utf8'));
  }
  const env = { DB: sqliteD1(db), INTAKE_SECRET: secret, LOCAL_CAPTURE: true, LOCAL_BOOKINGS: true };
  process.env.NODE_ENV = 'development';
  process.env.LOCAL_INTAKE_URL = 'http://127.0.0.1:8789';
  process.env.LOCAL_INTAKE_SECRET = secret;
  const payload = { ...minimum, projectType: 'Marketing Website', budgetRange: 'Under $2,500', honeypot: '' };
  const receipts = [];
  global.fetch = async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:8789/requests/idempotent');
    const result = await worker.fetch(new Request(url, init), env);
    assert.equal(result.status, 201);
    receipts.push(await result.clone().json());
    if (receipts.length === 1) throw new TypeError('synthetic connection loss after DB commit');
    return result;
  };
  assert.equal((await POST(post(payload))).status, 502);
  const rows = () => db.prepare('SELECT * FROM intake_requests').all();
  const intents = () => db.prepare('SELECT * FROM intake_notifications ORDER BY kind').all();
  const committed = rows();
  const outbox = intents();
  assert.equal(committed.length, 1);
  assert.equal(outbox.length, 2);
  assert.equal(committed[0].message, payload.message);
  assert.equal(committed[0].project_type, payload.projectType);
  assert.equal(committed[0].budget_range, payload.budgetRange);
  const retry = await POST(post(payload));
  assert.equal(retry.status, 200);
  assert.equal(retry.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await retry.json(), {
    success: true, message: 'Request received successfully.',
    reference: receipts[0].reference, bookingToken: receipts[0].bookingToken,
  });
  assert.match(receipts[0].bookingToken, /^[0-9a-f-]{36}$/);
  assert.deepEqual(receipts[1], receipts[0]);
  assert.deepEqual(rows(), committed);
  assert.deepEqual(intents(), outbox);
});
