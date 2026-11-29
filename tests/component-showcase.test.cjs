const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadTs } = require('./load-ts.cjs');

function page(host, forwardedHost) {
  return loadTs('app/component-showcase/page.tsx', {
    'next/headers': { headers: async () => new Headers({ ...(host ? { host } : {}), ...(forwardedHost ? { 'x-forwarded-host': forwardedHost } : {}) }) },
    'next/navigation': { notFound() { throw new Error('SHOWCASE_NOT_FOUND'); }, usePathname: () => '/component-showcase' },
  }).default;
}

function environment(t, mode, enabled) {
  const original = { ...process.env };
  t.after(() => { process.env = original; });
  process.env.NODE_ENV = mode;
  if (enabled === undefined) delete process.env.CHROMA_COMPONENT_SHOWCASE;
  else process.env.CHROMA_COMPONENT_SHOWCASE = enabled;
}

test('the component showcase is unavailable in production even with opt-in and a loopback host', async (t) => {
  environment(t, 'production', '1');
  await assert.rejects(page('127.0.0.1:3415')(), /SHOWCASE_NOT_FOUND/);
});

test('ordinary development sessions do not expose the component showcase', async (t) => {
  environment(t, 'development');
  await assert.rejects(page('localhost:3000')(), /SHOWCASE_NOT_FOUND/);
  process.env.CHROMA_COMPONENT_SHOWCASE = 'true';
  await assert.rejects(page('localhost:3000')(), /SHOWCASE_NOT_FOUND/);
});

test('an enabled showcase rejects non-loopback and spoofed forwarded hosts', async (t) => {
  environment(t, 'development', '1');
  for (const host of ['', 'chromapages.com', '192.168.1.20:3000', 'localhost.example:3000', '127.0.0.1.evil:3000', 'localhost:3000@evil.example']) {
    await assert.rejects(page(host, 'localhost:3000')(), /SHOWCASE_NOT_FOUND/);
  }
});
