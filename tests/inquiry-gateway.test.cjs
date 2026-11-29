const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./load-ts.cjs');

const bookingUrl = 'https://calendly.com/chromapages/new-meeting';
const draft = { name: 'Local Example', email: 'gateway@example.invalid', company: '', message: 'Synthetic inquiry for this test only.' };
const bookingToken = '350eff2e-95d8-4239-a37d-5f76e07ea29d';
const canonicalKey = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function loadGateway(getSearch, mocks = {}) {
  return loadTs('components/forms/inquiry-gateway.tsx', {
    'next/navigation': { useSearchParams: () => new URLSearchParams(getSearch()), usePathname: () => '/contact' },
    ...mocks,
  }).default;
}

function findElement(node, matches) {
  if (!React.isValidElement(node)) return;
  if (matches(node)) return node;
  for (const child of React.Children.toArray(node.props.children)) {
    const found = findElement(child, matches);
    if (found) return found;
  }
}

function contactSession(initialSearch = 'type=prospect') {
  let search = initialSearch;
  const state = [];
  const refs = [];
  const events = [];
  let index;
  let refIndex;
  const Form = () => null;
  const Gateway = loadGateway(() => search, {
    react: { ...React,
      useState(initial) {
        const slot = index++;
        if (!(slot in state)) state[slot] = initial;
        return [state[slot], (next) => { state[slot] = typeof next === 'function' ? next(state[slot]) : next; }];
      },
      useRef(value) { return refs[refIndex++] ??= { current: value }; },
      useEffect() {},
      useCallback: (callback) => callback,
    },
    './request-form': Form,
    '@/lib/analytics/events': { trackEvent: (event) => events.push(event) },
  });
  function render() {
    index = refIndex = 0;
    return Gateway({ bookingUrl });
  }
  function form() {
    return findElement(render(), (element) => element.type === Form)?.props;
  }
  return {
    form,
    html: () => renderToStaticMarkup(render()),
    events,
    select: (type) => { search = `type=${type}`; },
    submit(values = draft) {
      const active = form();
      active.onDraft(active.requestType, values);
      return active.runExclusive(() => active.onSend({ ...values, requestType: active.requestType, honeypot: '' }));
    },
    reset() {
      const action = findElement(render(), (element) => element.props.children === 'Send another inquiry');
      action.props.onClick();
    },
  };
}

test('server markup renders the chooser for absent or invalid selectors and safe typed forms for every real link', () => {
  let search = '';
  const Gateway = loadGateway(() => search);
  const html = () => renderToStaticMarkup(React.createElement(Gateway, { bookingUrl }));
  for (search of ['', 'type=', 'type=unknown', 'type=client&type=client']) {
    const gateway = html();
    assert.match(gateway, /How can we help\?/);
    assert.ok(gateway.includes(`href="${bookingUrl}"`));
    for (const type of ['prospect', 'client', 'question']) assert.ok(gateway.includes(`href="/contact?type=${type}"`));
    assert.doesNotMatch(gateway, /<form/);
  }
  for (const [type, heading, label] of [
    ['prospect', 'Tell us about your project.', 'What would you like your website to do?'],
    ['client', 'Tell us what you need help with.', 'What do you need help with?'],
    ['question', 'What would you like to know?', 'Your question'],
  ]) {
    search = `type=${type}`;
    const form = html();
    assert.ok(form.includes(heading) && form.includes(label));
    assert.match(form, /href="\/contact"[^>]*>.*?Back to request types/);
    assert.match(form, /<form[^>]*method="post"/);
    assert.match(form, /<noscript>JavaScript is required to submit this form\.<\/noscript>/);
    assert.match(form, /<fieldset disabled=""/);
    assert.match(form, /<button[^>]*type="submit"[^>]*disabled=""/);
    assert.match(form, /<a[^>]*target="_blank"[^>]*href="\/privacy-policy"/);
    assert.deepEqual([...form.matchAll(/<(?:input|textarea)[^>]*\bname="([^"]+)"/g)].map((match) => match[1]),
      ['name', 'email', 'company', 'message', 'honeypot']);
  }
});

test('an unconfirmed keyed attempt only retries the same bytes, then exposes a private-data-free receipt once', async (t) => {
  const session = contactSession('type=client');
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, key: options.headers['Idempotency-Key'], body: options.body });
    if (requests.length === 1) return Response.json({ success: true });
    if (requests.length === 2) return Response.json({ success: true, reference: 'REQ-0000' }, { status: 201 });
    return Response.json({ success: true, reference: 'REQ-0037', bookingToken });
  });
  session.form().onStart();
  session.form().onStart();
  await session.submit({ ...draft, projectType: 'unsupported' });
  assert.equal(session.form().failure, 'unconfirmed');
  assert.doesNotMatch(session.html(), /Your request was received/);
  await session.form().onRetry();
  assert.equal(session.form().failure, 'unconfirmed');
  assert.doesNotMatch(session.html(), /REQ-0000/);
  await session.form().onRetry();
  assert.equal(requests.length, 3);
  assert.deepEqual(requests, Array(3).fill(requests[0]));
  assert.equal(requests[0].url, '/api/intake/v2');
  assert.match(requests[0].key, canonicalKey);
  assert.deepEqual(JSON.parse(requests[0].body), {
    requestType: 'client', name: draft.name, email: draft.email, message: draft.message, honeypot: '',
  });
  const receipt = session.html();
  assert.match(receipt, /Your request was received\./);
  assert.match(receipt, /REQ-0037/);
  assert.match(receipt, /Client support/);
  assert.match(receipt, new RegExp(`href="${bookingUrl}\\?utm_content=${bookingToken}"`));
  assert.match(receipt, /referrerPolicy="no-referrer"|referrerpolicy="no-referrer"/);
  assert.doesNotMatch(receipt, /Local Example|gateway@example\.invalid|Synthetic inquiry/);
  assert.deepEqual(session.events, ['form_start', 'form_submit'].map((name) => ({
    name, location: 'request-form', pagePath: '/contact', pageType: 'request',
  })));
});

test('one send remains in flight across type changes; dismissing its receipt clears only the completed type', async (t) => {
  const session = contactSession();
  let accept;
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise((resolve) => { accept = resolve; }));
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { history: { replaceState() { session.select(''); } } } });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  });
  const sending = session.submit();
  session.select('question');
  const question = { ...draft, message: 'An unrelated unsent question.' };
  await session.submit(question);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(session.form().busy, true);
  assert.equal(session.form().sending, false);
  accept(Response.json({ success: true, reference: 'REQ-0042' }));
  await sending;
  assert.doesNotMatch(session.html(), /REQ-0042/);
  assert.deepEqual(session.form().getDraft('question'), question);
  session.select('prospect');
  assert.match(session.html(), /REQ-0042/);
  assert.ok(session.html().includes(`href="${bookingUrl}"`));
  session.reset();
  assert.match(session.html(), /How can we help\?/);
  session.select('prospect');
  assert.equal(session.form().getDraft('prospect'), undefined);
  assert.doesNotMatch(session.html(), /REQ-0042/);
  session.select('question');
  assert.deepEqual(session.form().getDraft('question'), question);
});

test('a key conflict cannot be retried; only a deliberate different inquiry gets a new key', async (t) => {
  const session = contactSession('type=question');
  const keys = [];
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    keys.push(options.headers['Idempotency-Key']);
    return Response.json({ success: false }, { status: keys.length === 1 ? 409 : 400 });
  });
  await session.submit();
  assert.equal(session.form().failure, 'conflict');
  await session.form().onRetry();
  assert.equal(keys.length, 1);
  session.form().onStartDifferent();
  assert.equal(session.form().failure, undefined);
  await session.submit();
  assert.equal(session.form().failure, 'rejected');
  assert.deepEqual(session.form().getDraft('question'), draft);
  assert.equal(keys.length, 2);
  assert.notEqual(keys[0], keys[1]);
  assert.equal(session.events.length, 0);
});
