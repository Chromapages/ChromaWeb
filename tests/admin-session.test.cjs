const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const test = require('node:test');
const { loadTs } = require('./load-ts.cjs');

function sessions(t, projectId = 'test-project') {
  const previous = {
    token: process.env.SANITY_API_WRITE_TOKEN,
    signing: process.env.SESSION_SIGNING_SECRET,
    password: process.env.ADMIN_PASSWORD,
  };
  process.env.SANITY_API_WRITE_TOKEN = 'test-write-token';
  process.env.SESSION_SIGNING_SECRET = 'test-session-signing-secret-0123456789abcdef';
  process.env.ADMIN_PASSWORD = 'test-admin-password';
  t.after(() => {
    for (const [key, value] of [
      ['SANITY_API_WRITE_TOKEN', previous.token],
      ['SESSION_SIGNING_SECRET', previous.signing],
      ['ADMIN_PASSWORD', previous.password],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const documents = new Map();
  const state = { failCreate: false, failRead: false, failDelete: false };
  const mocks = {
    'server-only': {},
    '@/lib/sanity/client': { projectId, dataset: 'production', apiVersion: '2024-03-01' },
    'next-sanity': {
      createClient(config) {
        assert.equal(config.useCdn, false);
        assert.equal(config.token, 'test-write-token');
        assert.equal(config.timeout, 10000);
        assert.equal(config.maxRetries, 0);
        return {
          async create(document, options) {
            if (state.failCreate) throw new Error('Storage unavailable');
            assert.equal(options.visibility, 'sync');
            documents.set(document._id, document);
          },
          async fetch(query, { id }, options) {
            if (state.failRead) throw new Error('Storage unavailable');
            assert.equal(options.cache, 'no-store');
            assert.match(query, /_type == "adminSession"/);
            return documents.get(id) ?? null;
          },
          async delete(id, options) {
            if (state.failDelete) throw new Error('Storage unavailable');
            assert.equal(options.visibility, 'sync');
            documents.delete(id);
          },
        };
      },
    },
  };
  return { documents, state, load: () => loadTs('lib/admin-session.ts', mocks) };
}

test('opaque sessions persist only a hash and validate across independent instances', async (t) => {
  const store = sessions(t);
  const issuer = store.load();
  const validator = store.load();
  const token = await issuer.createSessionToken();
  assert.match(token, /^[a-f0-9]{64}$/);
  const [document] = store.documents.values();
  assert.equal(document._id, `adminSession.${createHash('sha256').update(token).digest('hex')}`);
  assert.equal(document._type, 'adminSession');
  assert.equal(JSON.stringify(document).includes(token), false);
  assert.equal(await validator.isValidSessionToken(token), true);
  assert.equal(await validator.isValidSessionToken('authenticated'), false);
  assert.equal(await validator.isValidSessionToken(null), false);
  assert.equal(await validator.isValidSessionToken('0'.repeat(64)), false);
  await validator.revokeSessionToken(token);
  assert.equal(await issuer.isValidSessionToken(token), false);
});

test('expired or malformed expiry records cannot authenticate', async (t) => {
  const store = sessions(t);
  const session = store.load();
  const token = await session.createSessionToken();
  const [document] = store.documents.values();
  document.expiresAt = new Date(Date.now() - 1).toISOString();
  assert.equal(await session.isValidSessionToken(token), false);
  document.expiresAt = 'invalid';
  assert.equal(await session.isValidSessionToken(token), false);
});

test('forged records and password rotation cannot authenticate', async (t) => {
  const store = sessions(t);
  const session = store.load();
  const token = await session.createSessionToken();
  assert.equal(await session.isValidSessionToken(token), true);

  const forgedToken = 'ab'.repeat(32);
  const forgedId = `adminSession.${createHash('sha256').update(forgedToken).digest('hex')}`;
  store.documents.set(forgedId, {
    _id: forgedId,
    _type: 'adminSession',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  });
  assert.equal(await session.isValidSessionToken(forgedToken), false);

  process.env.ADMIN_PASSWORD = 'changed-admin-password';
  assert.equal(await session.isValidSessionToken(token), false);
});

test('storage failures fail closed and failed revocation does not remove a session', async (t) => {
  const store = sessions(t);
  const session = store.load();
  store.state.failCreate = true;
  await assert.rejects(session.createSessionToken());
  store.state.failCreate = false;
  const token = await session.createSessionToken();
  store.state.failRead = true;
  assert.equal(await session.isValidSessionToken(token), false);
  store.state.failRead = false;
  store.state.failDelete = true;
  await assert.rejects(session.revokeSessionToken(token));
  assert.equal(await session.isValidSessionToken(token), true);
});

test('missing project or server write token prevents session creation and validation', async (t) => {
  const store = sessions(t);
  const noProject = loadTs('lib/admin-session.ts', {
    'server-only': {},
    'next-sanity': { createClient() { throw new Error('Unexpected client'); } },
    '@/lib/sanity/client': { projectId: undefined, dataset: 'production', apiVersion: '2024-03-01' },
  });
  await assert.rejects(noProject.createSessionToken());
  assert.equal(await noProject.isValidSessionToken('a'.repeat(64)), false);
  const session = store.load();
  delete process.env.SANITY_API_WRITE_TOKEN;
  await assert.rejects(session.createSessionToken());
  assert.equal(await session.isValidSessionToken('a'.repeat(64)), false);
});

const nextServer = {
  NextResponse: {
    json(body, options) {
      const response = Response.json(body, options);
      response.cookies = new Map();
      response.cookies.set = (name, value, attributes) =>
        Map.prototype.set.call(response.cookies, name, { value, ...attributes });
      return response;
    },
    redirect(url) { return { redirect: url.pathname }; },
    next() { return { next: true }; },
  },
};

test('logout clears the cookie only after successful durable revocation', async () => {
  let fail = true;
  const route = loadTs('app/api/admin/logout/route.ts', {
    'next/server': nextServer,
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'opaque-token' }) }) },
    '@/lib/admin-session': {
      SESSION_COOKIE: 'admin',
      async revokeSessionToken(token) {
        assert.equal(token, 'opaque-token');
        if (fail) throw new Error('Storage unavailable');
      },
    },
  });
  const failure = await route.POST();
  assert.equal(failure.status, 503);
  assert.equal((await failure.json()).success, false);
  assert.equal(failure.cookies.size, 0);
  fail = false;
  const success = await route.POST();
  assert.equal((await success.json()).success, true);
  assert.equal(success.cookies.get('admin').maxAge, 0);
});

test('proxy and requests endpoint await validation and reject invalid sessions', async () => {
  const session = { SESSION_COOKIE: 'admin', isValidSessionToken: async () => false };
  const proxy = loadTs('proxy.ts', {
    'next/server': nextServer,
    '@/lib/admin-session': session,
  });
  const request = {
    cookies: { get: () => ({ value: 'authenticated' }) },
    nextUrl: { pathname: '/portal-admin' },
    url: 'https://example.test/portal-admin',
  };
  assert.deepEqual(await proxy.proxy(request), { redirect: '/portal-admin/login' });
  session.isValidSessionToken = async () => true;
  assert.deepEqual(await proxy.proxy(request), { next: true });
  request.nextUrl.pathname = '/portal-admin/login';
  assert.deepEqual(await proxy.proxy(request), { redirect: '/portal-admin' });
  session.isValidSessionToken = async () => false;
  const mocks = {
    'server-only': {},
    'next/headers': { cookies: async () => request.cookies },
    '@/lib/admin-session': session,
  };
  const list = loadTs('app/api/admin/requests/route.ts', mocks);
  const update = loadTs('app/api/admin/requests/[id]/route.ts', mocks);
  const denied = await list.GET(listRequest('?cursor='));
  assert.equal(denied.status, 401);
  assert.equal(denied.headers.get('cache-control'), 'no-store');
  assert.equal((await update.PATCH(updateRequest({ status: 'done' }), updateContext())).status, 401);
});

test('login issues no cookie if durable session creation fails', async (t) => {
  const previous = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = 'test-password';
  t.after(() => {
    if (previous === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  });
  let fail = true;
  const route = loadTs('app/api/admin/login/route.ts', {
    'server-only': {},
    'next/server': nextServer,
    '@/lib/admin-session': {
      SESSION_COOKIE: 'admin', SESSION_MAX_AGE: 604800,
      async createSessionToken() {
        if (fail) throw new Error('Storage unavailable');
        return 'opaque-token';
      },
    },
    '@/lib/login-throttle': {
      async assertLoginAllowed() {},
      async recordLoginFailure() {},
      async clearLoginFailures() {},
    },
  });
  const request = (password) => new Request('https://example.test/api/admin/login', {
    method: 'POST', body: JSON.stringify({ password }),
  });
  const failure = await route.POST(request('test-password'));
  assert.equal(failure.status, 503);
  assert.equal(failure.cookies.size, 0);
  assert.equal((await route.POST(request('wrong'))).status, 403);
  fail = false;
  const success = await route.POST(request('test-password'));
  assert.equal(success.status, 200);
  assert.equal(success.cookies.get('admin').value, 'opaque-token');
  assert.equal(success.cookies.get('admin').httpOnly, true);
});

test('login returns a bounded throttle response without a cookie', async (t) => {
  const previous = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = 'test-password';
  t.after(() => {
    if (previous === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  });
  const route = loadTs('app/api/admin/login/route.ts', {
    'server-only': {},
    'next/server': nextServer,
    '@/lib/admin-session': {
      SESSION_COOKIE: 'admin', SESSION_MAX_AGE: 604800,
      async createSessionToken() { return 'opaque-token'; },
    },
    '@/lib/login-throttle': {
      async assertLoginAllowed() {
        const error = new Error('throttled');
        error.status = 429;
        error.retryAfter = 60;
        throw error;
      },
      async recordLoginFailure() {},
      async clearLoginFailures() {},
    },
  });
  const response = await route.POST(new Request('https://example.test/api/admin/login', {
    method: 'POST', body: JSON.stringify({ password: 'test-password' }),
  }));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '60');
  assert.equal(response.cookies.size, 0);
});

const storedRequest = {
  id: '350eff2e-95d8-4239-a37d-5f76e07ea29d', reference: 'REQ-0001', status: 'new', requestType: 'prospect',
  name: 'Offline Example', email: 'offline@example.invalid', company: '', projectType: '', budgetRange: '',
  message: 'A synthetic inquiry.', notes: '',
  createdAt: '2026-11-21T10:00:00.000Z', updatedAt: '2026-11-21T10:00:00.000Z',
};
const listRequest = (query = '') => new Request(`https://site.invalid/api/admin/requests${query}`);
const updateContext = (id = storedRequest.id) => ({ params: Promise.resolve({ id }) });
const updateRequest = (data) => new Request(`https://site.invalid/api/admin/requests/${storedRequest.id}`, {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
});

function authenticatedRoutes(t) {
  const previous = { ...process.env };
  t.after(() => { process.env = previous; });
  process.env.WORKER_URL = 'https://worker.invalid/';
  process.env.WORKER_SECRET = 'offline-worker-token';
  const mocks = {
    'server-only': {},
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'opaque-token' }) }) },
    '@/lib/admin-session': { SESSION_COOKIE: 'admin', isValidSessionToken: async (value) => value === 'opaque-token' },
  };
  return {
    GET: loadTs('app/api/admin/requests/route.ts', mocks).GET,
    PATCH: loadTs('app/api/admin/requests/[id]/route.ts', mocks).PATCH,
  };
}

test('authenticated request list requires Worker config and verifies the returned records', async (t) => {
  const { GET } = authenticatedRoutes(t);
  const cursor = 'position~a+ /?&=✓';
  let respond = () => Response.json({
    ok: true, requests: [{ ...storedRequest, internal: 'not returned' }], nextCursor: cursor,
  });
  const fetchMock = t.mock.method(global, 'fetch', async (_url, options) => {
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.get('authorization'), 'Bearer offline-worker-token');
    assert.equal(options.cache, 'no-store');
    return respond();
  });
  for (const query of ['?cursor=', '?cursor=first&cursor=second']) {
    const invalid = await GET(listRequest(query));
    assert.equal(invalid.status, 400);
    assert.equal(invalid.headers.get('cache-control'), 'no-store');
  }
  delete process.env.WORKER_SECRET;
  const unavailable = await GET(listRequest());
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get('cache-control'), 'no-store');
  assert.equal(fetchMock.mock.callCount(), 0);
  process.env.WORKER_SECRET = 'offline-worker-token';

  const first = await GET(listRequest());
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await first.json(), { success: true, requests: [storedRequest], nextCursor: cursor });
  assert.equal(fetchMock.mock.calls[0].arguments[0], 'https://worker.invalid/requests');

  const notifications = {
    internal: { status: 'accepted', recordedAt: '2026-11-21T10:00:00.000Z', httpStatus: 204 },
    acknowledgment: { status: 'ambiguous', recordedAt: '2026-11-21T10:01:00.000Z' },
  };
  respond = () => Response.json({ ok: true, nextCursor: null, requests: [{
    ...storedRequest, notifications: { ...notifications,
      internal: { ...notifications.internal, body: 'private provider response', token: 'private credential' },
    },
  }] });
  const withEvidence = await GET(listRequest());
  assert.equal(withEvidence.status, 200);
  assert.equal(withEvidence.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await withEvidence.json()).requests[0].notifications, notifications);

  respond = () => Response.json({ ok: true, requests: [], nextCursor: null });
  const last = await GET(listRequest(`?${new URLSearchParams({ cursor, limit: '1' })}`));
  assert.equal(last.status, 200);
  assert.equal(last.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await last.json(), { success: true, requests: [], nextCursor: null });
  const forwarded = new URL(fetchMock.mock.calls.at(-1).arguments[0]);
  assert.equal(forwarded.origin + forwarded.pathname, 'https://worker.invalid/requests');
  assert.deepEqual([...forwarded.searchParams], [['cursor', cursor]]);

  for (const [status, reply] of [
    [502, () => Response.json({ ok: true, requests: [storedRequest] })],
    [502, () => Response.json({ ok: true, requests: [], nextCursor: '' })],
    [502, () => Response.json({ ok: true, requests: [{ ...storedRequest, status: 'unknown' }], nextCursor: null })],
    [502, () => Response.json({ ok: true, requests: [{ ...storedRequest, notifications: {
      internal: { status: 'delivered', body: 'private provider response' },
    } }], nextCursor: null })],
    [502, () => new Response('private upstream diagnostic', { status: 400 })],
    [504, () => { throw new DOMException('private upstream diagnostic', 'TimeoutError'); }],
  ]) {
    respond = reply;
    const failed = await GET(listRequest());
    assert.equal(failed.status, status);
    assert.equal(failed.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await failed.json(), { success: false, message: 'Unable to load requests.' });
  }
});

test('authenticated PATCH validates id/fields and maps Worker errors without exposing them', async (t) => {
  const { PATCH } = authenticatedRoutes(t);
  const changes = { status: 'in_review', notes: '  QA\nreviewed ✓  ' };
  const updated = { ...storedRequest, ...changes, updatedAt: '2026-11-21T11:20:00.000Z' };
  let respond = () => Response.json({ ok: true, request: updated });
  const fetchMock = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, `https://worker.invalid/requests/${storedRequest.id}`);
    assert.equal(options.method, 'PATCH');
    assert.equal(options.headers.get('authorization'), 'Bearer offline-worker-token');
    assert.deepEqual(JSON.parse(options.body), changes);
    return respond();
  });
  for (const body of [{}, { status: 'invalid' }, { notes: 'x'.repeat(5001) }, { ...changes, email: 'not-allowed' }]) {
    assert.equal((await PATCH(updateRequest(body), updateContext())).status, 400);
  }
  assert.equal((await PATCH(updateRequest(changes), updateContext('../alternate'))).status, 400);
  delete process.env.WORKER_SECRET;
  assert.equal((await PATCH(updateRequest(changes), updateContext())).status, 503);
  assert.equal(fetchMock.mock.callCount(), 0);
  process.env.WORKER_SECRET = 'offline-worker-token';
  const accepted = await PATCH(updateRequest(changes), updateContext());
  assert.equal(accepted.status, 200);
  assert.deepEqual(await accepted.json(), { success: true, request: updated });
  const uppercase = await PATCH(updateRequest(changes), updateContext(storedRequest.id.toUpperCase()));
  assert.equal(uppercase.status, 200);
  assert.deepEqual(await uppercase.json(), { success: true, request: updated });
  for (const [status, reply] of [
    [404, () => new Response('private upstream diagnostic', { status: 404 })],
    [502, () => Response.json({ ok: true, request: { ...updated, requestType: 'unknown' } })],
    [502, () => Response.json({ ok: true, request: { ...updated, id: '64ceca7b-3684-43d7-8791-591a55e8de75' } })],
    [504, () => { throw new DOMException('private upstream diagnostic', 'TimeoutError'); }],
  ]) {
    respond = reply;
    const response = await PATCH(updateRequest(changes), updateContext());
    assert.equal(response.status, status);
    assert.doesNotMatch(await response.text(), /private upstream diagnostic/);
  }
});
