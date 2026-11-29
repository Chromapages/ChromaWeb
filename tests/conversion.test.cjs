require('next/dist/server/node-environment-baseline');
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { parse, evaluate } = require('groq-js');
const { renderToStaticMarkup } = require('react-dom/server');
const React = require('react');
const { loadTs } = require('./load-ts.cjs');

const originalFetch = global.fetch;
const originalEnv = { ...process.env };
afterEach(() => {
  global.fetch = originalFetch;
  process.env = { ...originalEnv };
});

const submission = {
  name: 'QA Example', email: 'qa@example.invalid', requestType: 'prospect',
  projectType: 'Marketing Website', budgetRange: '', message: 'Controlled local regression inquiry.',
};
const acceptance = {
  ok: true, id: '350eff2e-95d8-4239-a37d-5f76e07ea29d', reference: 'REQ-0001',
  createdAt: '2026-11-21T10:00:00.000Z',
};
const request = (payload = submission) => new Request('https://site.invalid/api/intake', {
  method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' },
});
function intake() {
  process.env.WORKER_URL = 'https://worker.invalid';
  process.env.WORKER_SECRET = 'offline-worker-token';
  return loadTs('app/api/intake/route.ts', { 'server-only': {} }).POST;
}

test('intake rejects invalid input and honeypots without contacting the Worker', async () => {
  const POST = intake();
  global.fetch = () => assert.fail('invalid input must not leave the server');
  for (const payload of [{}, { ...submission, honeypot: 'bot' }, { ...submission, projectType: 'arbitrary' }]) {
    assert.equal((await POST(request(payload))).status, 400);
  }
  assert.equal((await POST(new Request('https://site.invalid/api/intake', { method: 'POST', body: '{' }))).status, 400);
});

test('intake rejects cross-site or non-JSON requests before forwarding', async () => {
  const POST = intake();
  global.fetch = () => assert.fail('rejected intake must not leave the server');
  const crossSite = new Request('https://site.invalid/api/intake', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.invalid', 'Sec-Fetch-Site': 'cross-site' },
    body: JSON.stringify(submission),
  });
  assert.equal((await POST(crossSite)).status, 403);
  const textPlain = new Request('https://site.invalid/api/intake', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(submission),
  });
  assert.equal((await POST(textPlain)).status, 400);
});

test('intake fails closed for missing or unsafe Worker configuration', async () => {
  const POST = intake();
  let calls = 0;
  global.fetch = () => { calls++; throw new Error('Unexpected Worker call'); };
  delete process.env.WORKER_SECRET;
  assert.equal((await POST(request())).status, 503);
  process.env.WORKER_SECRET = '  ';
  assert.equal((await POST(request())).status, 503);
  process.env.WORKER_SECRET = 'offline-worker-token';
  for (const base of [
    'http://worker.invalid', 'https://user@worker.invalid', 'https://worker.invalid/private',
    'https://worker.invalid/?', 'https://worker.invalid/#', 'https://worker.invalid/./',
  ]) {
    process.env.WORKER_URL = base;
    assert.equal((await POST(request())).status, 503);
  }
  assert.equal(calls, 0);
});

test('the intake HTTP override is loopback-only and development-only', async () => {
  const POST = intake();
  process.env.NODE_ENV = 'development';
  process.env.LOCAL_INTAKE_SECRET = 'isolated-preview-fixture';
  global.fetch = () => assert.fail('an invalid local origin must not be contacted');
  for (const origin of ['http://worker.invalid:8789', 'http://127.0.0.1:8789/other']) {
    process.env.LOCAL_INTAKE_URL = origin;
    assert.equal((await POST(request())).status, 503);
  }
  process.env.LOCAL_INTAKE_URL = 'http://127.0.0.1:8789';
  delete process.env.LOCAL_INTAKE_SECRET;
  assert.equal((await POST(request())).status, 503);
  process.env.LOCAL_INTAKE_SECRET = 'isolated-preview-fixture';
  let target;
  const bookingToken = 'a3f918c2-a8df-44e8-b42e-aa34e87b379d';
  global.fetch = async (url, options) => {
    target = url;
    assert.equal(options.headers.get('Authorization'),
      url.startsWith('http:') ? 'Bearer isolated-preview-fixture' : 'Bearer offline-worker-token');
    return Response.json({ ...acceptance, bookingToken }, { status: 201 });
  };
  const localReceipt = await POST(request());
  assert.equal(localReceipt.status, 200);
  assert.equal((await localReceipt.json()).bookingToken, bookingToken);
  assert.equal(target, 'http://127.0.0.1:8789/requests');
  process.env.NODE_ENV = 'production';
  const productionReceipt = await POST(request());
  assert.equal(productionReceipt.status, 200);
  assert.equal('bookingToken' in await productionReceipt.json(), false);
  assert.equal(target, 'https://worker.invalid/requests');
});

test('intake requires a 201 and a complete Worker receipt', async () => {
  const POST = intake();
  for (const payload of [{}, { ...acceptance, ok: false }, { ...acceptance, reference: '' }, { ...acceptance, createdAt: null }]) {
    global.fetch = async () => Response.json(payload, { status: 201 });
    const response = await POST(request());
    assert.equal(response.status, 502);
    assert.equal((await response.json()).success, false);
  }
  global.fetch = async () => new Response('not JSON', { status: 201 });
  assert.equal((await POST(request())).status, 502);
  global.fetch = async () => Response.json(acceptance);
  assert.equal((await POST(request())).status, 502);
});

test('intake keeps the complete message and returns only a public receipt', async () => {
  const POST = intake();
  let calls = 0;
  let message;
  global.fetch = async (url, options) => {
    calls++;
    assert.equal(url, 'https://worker.invalid/requests');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.get('authorization'), 'Bearer offline-worker-token');
    assert.equal(options.headers.get('content-type'), 'application/json');
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.redirect, 'error');
    assert.deepEqual(JSON.parse(options.body), { ...submission, message });
    return Response.json({ ...acceptance, extraPrivateData: 'not public' }, { status: 201 });
  };
  const start = '  Start\n東京 🔧\n';
  const end = '\nEnd  ';
  for (const length of [2000, 10000]) {
    message = start + '界'.repeat(length - start.length - end.length) + end;
    const response = await POST(request({ ...submission, message, honeypot: '' }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true, message: 'Request received successfully.', reference: 'REQ-0001',
    });
  }
  assert.equal(calls, 2);
});

test('intake rejects over-limit fields and actual streamed bytes before forwarding', async () => {
  const POST = intake();
  let calls = 0;
  global.fetch = () => { calls++; throw new Error('Unexpected Worker call'); };
  for (const [field, value] of Object.entries({
    name: 'a'.repeat(121), email: `${'a'.repeat(244)}@example.test`,
    company: 'a'.repeat(121), projectType: 'a'.repeat(121),
    budgetRange: 'a'.repeat(121), message: 'a'.repeat(10001),
  })) {
    const response = await POST(request({ ...submission, [field]: value }));
    assert.equal(response.status, 400);
    assert.ok((await response.json()).errors[field]?.length);
  }
  const json = JSON.stringify({ ...submission, message: '界'.repeat(10000) });
  const bytes = new TextEncoder().encode(json + ' '.repeat(32769 - Buffer.byteLength(json)));
  let next = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (next >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(next, next += 4096));
    },
  });
  const response = await POST(new Request('https://site.invalid/api/intake', {
    method: 'POST', body, duplex: 'half', headers: { 'Content-Type': 'application/json' },
  }));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).success, false);
  assert.equal(calls, 0);
});

test('intake maps rejection, network failure and timeouts without leaking upstream content', async () => {
  const POST = intake();
  global.fetch = async () => new Response('private upstream diagnostics', { status: 500 });
  assert.equal((await POST(request())).status, 502);
  global.fetch = async () => { throw new Error('secret-bearing upstream URL'); };
  const network = await POST(request());
  assert.equal(network.status, 502);
  assert.doesNotMatch(await network.text(), /secret-bearing/);
  global.fetch = async () => { throw new DOMException('timeout', 'TimeoutError'); };
  assert.equal((await POST(request())).status, 504);
});

const groq = (strings, ...values) => strings.reduce((query, part, i) => query + part + (values[i] ?? ''), '');
const queries = () => loadTs('lib/sanity/queries.ts', { 'next-sanity': { groq } });
const block = (text) => ({ _type: 'block', children: [{ _type: 'span', text }] });
const approved = {
  _id: 'approved', _type: 'caseStudy', title: 'Approved project', slug: { current: 'approved' },
  proofStatus: 'approved', proofClassification: 'clientProject',
  excerpt: 'Owner-approved project summary.', content: [block('Verified work.')],
};
async function query(query, dataset, params = {}) {
  return (await evaluate(parse(query), { dataset, params })).get();
}

test('listing and detail share eligibility: only approved, populated case studies', async () => {
  const { caseStudiesQuery, projectBySlugQuery } = queries();
  const dataset = [approved,
    { ...approved, _id: 'unapproved', slug: { current: 'unapproved' }, proofStatus: 'draft' },
    { ...approved, _id: 'empty', slug: { current: 'empty' }, content: [] },
    { ...approved, _id: 'blank', slug: { current: 'blank' }, content: [block('')] },
    { ...approved, _id: 'no-title', slug: { current: 'no-title' }, title: '' },
    { ...approved, _id: 'no-summary', slug: { current: 'no-summary' }, excerpt: '' },
    { ...approved, _id: 'no-slug', slug: { current: '' } },
    { ...approved, _id: 'unclassified', slug: { current: 'unclassified' }, proofClassification: undefined },
    { ...approved, _id: 'invalid-classification', slug: { current: 'invalid-classification' }, proofClassification: 'other' },
  ];
  const listings = await query(caseStudiesQuery, dataset);
  assert.deepEqual(listings.map((project) => project.slug), ['approved']);
  for (const project of listings) {
    const detail = await query(projectBySlugQuery, dataset, { slug: project.slug });
    assert.equal(detail.title, project.title);
    assert.equal(detail.proofClassification, 'clientProject');
    assert.equal(project.proofClassification, 'clientProject');
    assert.equal(detail.excerpt, project.excerpt);
    assert.ok(detail.content.length);
  }
  for (const slug of ['empty', 'unclassified', 'invalid-classification']) {
    assert.equal(await query(projectBySlugQuery, dataset, { slug }), null);
  }
});

test('CMS navigation projects href and falls back without usable entries', async () => {
  const { navigation } = loadTs('lib/site.ts');
  const unusable = [
    { label: 'Missing' },
    { label: 'Empty', path: '' },
    { label: 'Whitespace', path: '   ' },
    { label: 'Protocol relative', path: '//example.invalid' },
    { label: 'Non-link', path: 'javascript:void(0)' },
    { label: ' ', path: '/services' },
  ];
  for (const [items, expected] of [
    [[{ label: 'Our work', path: '/work' }, ...unusable], [{ label: 'Our work', href: '/work' }]],
    [unusable, navigation],
    [null, navigation],
  ]) {
    const dataset = items ? [{ _id: 'nav', _type: 'navigation', items }] : [];
    const { getNavigation } = loadTs('lib/sanity/fetch.ts', {
      './client': { client: { fetch: (source) => query(source, dataset) } },
      'next-sanity': { groq },
    });
    assert.deepEqual(await getNavigation(), expected);
  }
});

test('only Studio routes receive the Sanity content security policy', async () => {
  const { unstable_getResponseFromNextConfig } = require('next/experimental/testing/server');
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'synthetic-cms';
  const nextConfig = loadTs('next.config.ts').default;
  for (const [path, studio] of [['/', false], ['/portal-admin', false], ['/portal-admin/login', false], ['/admin', true], ['/admin/structure', true]]) {
    const response = await unstable_getResponseFromNextConfig({ url: `https://example.invalid${path}`, nextConfig });
    const policy = response.headers.get('content-security-policy');
    assert.ok(policy, path);
    const connections = policy.split('; ').find((directive) => directive.startsWith('connect-src ')).split(' ');
    for (const host of ['api.sanity.io', 'cdn.sanity.io', 'synthetic-cms.api.sanity.io', 'synthetic-cms.apicdn.sanity.io']) {
      assert.equal(connections.includes(`https://${host}`), studio, `${path}: ${host}`);
    }
    const scripts = policy.split('; ').find((directive) => directive.startsWith('script-src ')).split(' ');
    assert.equal(scripts.includes('https://core.sanity-cdn.com'), studio, path);
    if (!studio) assert.doesNotMatch(policy, /sanity\.io/);
  }
});

test('the canonical host redirect is permanent and preserves the path and query', async () => {
  const { unstable_getResponseFromNextConfig } = require('next/experimental/testing/server');
  const nextConfig = loadTs('next.config.ts').default;
  for (const path of ['/', '/contact?ref=test']) {
    const response = await unstable_getResponseFromNextConfig({
      url: `https://www.chromapages.com${path}`, headers: { host: 'www.chromapages.com' }, nextConfig,
    });
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), `https://chromapages.com${path}`);
  }
  for (const url of ['https://chromapages.com/', 'http://localhost:3010/', 'https://www-chromapages-com/']) {
    const response = await unstable_getResponseFromNextConfig({ url, headers: { host: new URL(url).host }, nextConfig });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
  }
});

test('pricing fallback uses existing offers in missing, failed and empty CMS states', async () => {
  const { pricingOffers } = loadTs('lib/site.ts');
  for (const client of [null, { fetch: async () => [] }, { fetch: async () => null }, { fetch: async () => { throw new Error('offline'); } }]) {
    const { getPricingServices } = loadTs('lib/sanity/fetch.ts', { './client': { client }, 'next-sanity': { groq } });
    assert.deepEqual(await getPricingServices(), pricingOffers);
  }
  const cmsOffers = [{ title: 'Configured offer', summary: 'Existing approved CMS content.' }];
  const { getPricingServices } = loadTs('lib/sanity/fetch.ts', {
    './client': { client: { fetch: async () => cmsOffers } }, 'next-sanity': { groq },
  });
  assert.deepEqual(await getPricingServices(), cmsOffers);
});

test('empty CMS uses approved services and process steps without substituting case studies', async () => {
  const { services, processSteps } = loadTs('lib/site.ts');
  const { getServices, getProcessSteps, getCaseStudies, getCaseStudyBySlug } = loadTs('lib/sanity/fetch.ts', {
    './client': { client: { fetch: (source, params) => query(source, [], params) } },
    'next-sanity': { groq },
  });
  assert.deepEqual(await getServices(), services);
  assert.deepEqual(await getProcessSteps(), processSteps);
  assert.deepEqual(await getCaseStudies(), []);
  assert.equal(await getCaseStudyBySlug('service-site-refresh'), null);
});

test('proof card follows explicit classification and omits invented results', () => {
  const ProjectCard = loadTs('components/cards/project-card.tsx', {
    '@/components/ui/button': ({ href, children }) => React.createElement('a', { href }, children),
  }).default;
  for (const [proofClassification, label, client] of [
    ['internalConcept', 'Internal concept', 'Legacy client value'],
    ['clientProject', 'Client project', undefined],
  ]) {
    const project = { title: 'Verified project', slug: 'verified', excerpt: 'Verified summary', proofClassification, client };
    const html = renderToStaticMarkup(React.createElement(ProjectCard, { project }));
    assert.match(html, /href="\/work\/verified"/);
    assert.ok(html.includes(label), 'proof classification remains visible');
    assert.doesNotMatch(html, /Result:|Digital Transformation|Development|Design<|See Case Study/);
  }
});

function findElement(node, predicate) {
  if (!node || typeof node !== 'object') return undefined;
  if (predicate(node)) return node;
  for (const child of React.Children.toArray(node.props?.children)) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
}

function requestForm({ hydrated = true, failure } = {}) {
  const state = [];
  const refs = [];
  let stateIndex;
  let refIndex;
  let resets = 0;
  const events = [];
  const sent = [];
  const RequestForm = loadTs('components/forms/request-form.tsx', {
    react: { ...React,
      useState(initial) {
        const index = stateIndex++;
        if (!(index in state)) state[index] = initial;
        return [state[index], (value) => { state[index] = value; }];
      },
      useRef(current) { return refs[refIndex++] ??= { current }; },
      useEffect: () => {},
      useLayoutEffect: () => {},
      useSyncExternalStore: (_subscribe, client, server) => hydrated ? client() : server(),
    },
    'next/navigation': { usePathname: () => '/contact' },
    'react-hook-form': { useForm: () => ({
      register: (name) => ({ name }), handleSubmit: (callback) => () => callback(submission),
      watch: () => 'prospect', subscribe: () => () => {},
      formState: { errors: {}, submitCount: 0 },
      setFocus: () => {}, reset: () => { resets++; },
    }) },
    '@/components/ui/button': ({ children, type, disabled }) => React.createElement('button', { type, disabled }, children),
    '@/lib/analytics/events': { trackEvent: (event) => events.push(event) },
  }).default;
  function render() {
    stateIndex = refIndex = 0;
    return RequestForm({
      requestType: 'prospect',
      getDraft: () => undefined,
      busy: false,
      sending: false,
      failure,
      recoveryFocus: undefined,
      onDraft: () => {},
      onStart: () => {},
      runExclusive: async (action) => { await action(); },
      onSend: async (values) => { sent.push(values); },
      onRetry: () => {},
      onStartDifferent: () => {},
    });
  }
  const form = findElement(render(), (node) => node.type === 'form');
  return {
    submit: () => form.props.onSubmit({ preventDefault() {} }),
    render,
    state,
    events,
    sent,
    resets: () => resets,
  };
}

test('public form presents an unconfirmed failure without success or reset', () => {
  const form = requestForm({ failure: 'unconfirmed' });
  const html = renderToStaticMarkup(form.render());
  assert.match(html, /Receipt not confirmed/);
  assert.match(html, /We couldn’t confirm receipt/);
  assert.match(html, /<textarea[^>]+name="message"/);
  assert.doesNotMatch(html, /Your request was received|Reference:|Book a call/);
  assert.equal(form.resets(), 0);
});

test('public form delegates one validated submission without resetting', async () => {
  const form = requestForm();
  await form.submit();
  assert.equal(form.sent.length, 1);
  assert.equal(form.sent[0].requestType, 'prospect');
  assert.equal(form.sent[0].name, submission.name);
  assert.equal(form.resets(), 0);
});

test('the unhydrated form cannot submit and renders an honest no-script notice', async () => {
  const form = requestForm({ hydrated: false });
  const html = renderToStaticMarkup(form.render());
  assert.match(html, /<noscript>JavaScript is required to submit this form\.<\/noscript>/);
  assert.match(html, /<fieldset disabled=""/);
  assert.match(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  assert.doesNotMatch(html, /mailto:/);
  await form.submit();
  assert.equal(form.sent.length, 0);
  assert.deepEqual(form.events, []);
  assert.equal(form.resets(), 0);
});

const displayMocks = {
  '@/components/sections/hero': () => null,
  '@/components/sections/cta-block': () => null,
  '@/components/ui/section-heading': ({ title }) => React.createElement('h2', null, title),
  '@/components/ui/button': ({ href, children }) => React.createElement('a', { href }, children),
};

test('Services keeps canonical destinations, merges published copy, and retains published extras', async () => {
  const Services = loadTs('app/(marketing)/services/page.tsx', {
    ...displayMocks,
    './sticky-services-stack.module.css': {},
    './services.module.css': {},
    '@/lib/sanity/fetch': { getServices: async () => [
      { slug: 'landing-pages', title: 'Renamed in CMS', summary: 'A published campaign summary.' },
      { slug: 'advisory-audit', title: 'Advisory Audit', summary: 'Review your existing website.' },
    ] },
  }).default;
  const html = renderToStaticMarkup(await Services());
  const panels = html.split("<article").slice(1);
  const links = panels.map((panel) => [...panel.matchAll(/href="\/services\/([^"]+)"/g)].map((match) => match[1]));
  assert.deepEqual(links, [
    ['marketing-websites', 'ongoing-support'],
    ['landing-pages', 'marketing-websites'],
    ['ecommerce', 'landing-pages'],
    ['web-apps', 'marketing-websites'],
    ['ongoing-support', 'marketing-websites'],
    ['advisory-audit'],
  ]);
  assert.match(html, /Explore Landing Pages/);
  assert.match(html, /A published campaign summary/);
  assert.match(html, /Explore Advisory Audit/);
  assert.doesNotMatch(html, /Renamed in CMS/);
  for (const panel of panels.slice(0, 5)) {
    const deliverables = panel.match(/aria-label="Example deliverables"[^>]*>(.*?)<\/ul>/)?.[1];
    assert.equal((deliverables?.match(/<li>/g) ?? []).length, 3);
  }
  assert.match(panels[2], />Storefront<\/li><li>Product pages<\/li><li>Checkout</);
  assert.doesNotMatch(panels[5], /Example deliverables/);
  assert.deepEqual(panels.map((panel) => panel.includes("Good fit if:")),
    [true, true, true, true, true, false]);
  assert.match(panels[1], /one audience.*one clear action/);
  assert.match(panels[4], /key pages are outdated or hard to use/);
});

test('Work labels temporary reference sites and removes them once approved client work is available', async () => {
  let projects = [];
  const Work = loadTs('app/(marketing)/work/page.tsx', {
    './work-project-deck.module.css': {},
    './work.module.css': {},
    ...displayMocks, '@/lib/sanity/fetch': { getCaseStudies: async () => projects },
  }).default;
  const html = renderToStaticMarkup(await Work());
  assert.equal((html.match(/Reference example ·/g) ?? []).length, 3);
  assert.equal((html.match(/aria-label="Visit reference site:/g) ?? []).length, 3);
  assert.doesNotMatch(html, /href="\/work\//);

  projects = [{ slug: 'client-website', title: 'Client website', proofClassification: 'clientProject' }];
  const withClient = renderToStaticMarkup(await Work());
  assert.match(withClient, /href="\/work\/client-website"/);
  assert.doesNotMatch(withClient, /Visit reference site:|work-deck-preview/);
});

test('Work stacks only eligible client screenshots and retains other case studies', async () => {
  const makeProject = (slug, proofClassification, alt) => ({
    slug, title: slug, proofClassification, excerpt: `Project notes for ${slug}`,
    mainImage: { asset: { _ref: `image-${slug}-1600x900-png` }, alt },
  });
  const image = (asset) => ({
    width() { return this; },
    height() { return this; },
    url() {
      if (asset._ref.includes('broken')) throw Error('Invalid image reference');
      return `https://cdn.sanity.io/images/${asset._ref}.png`;
    },
  });
  const Work = loadTs('app/(marketing)/work/page.tsx', {
    ...displayMocks,
    './work-project-deck.module.css': {},
    './work.module.css': {},
    'next/image': ({ src, alt }) => React.createElement('img', { src, alt }),
    '@/lib/sanity/image': { urlFor: ({ asset }) => image(asset) },
    '@/lib/sanity/fetch': { getCaseStudies: async () => [
      makeProject('client-website', 'clientProject', 'Client website screenshot'),
      makeProject('internal-concept', 'internalConcept', 'Concept screenshot'),
      makeProject('no-alt', 'clientProject', ' '),
      makeProject('broken', 'clientProject', 'Invalid screenshot reference'),
    ] },
  }).default;
  const html = renderToStaticMarkup(await Work());
  assert.match(html, /Selected client projects/);
  const [stack, listing] = html.split('More projects');
  assert.match(stack, /alt="Client website screenshot"/);
  assert.match(stack, /href="\/work\/client-website"/);
  assert.doesNotMatch(stack, /\/work\/(?:internal-concept|no-alt|broken)"/);
  assert.match(listing, /Internal concept/);
  for (const slug of ['internal-concept', 'no-alt', 'broken']) {
    assert.match(listing, new RegExp(`href="/work/${slug}"`));
  }
  assert.doesNotMatch(listing, /alt="Invalid screenshot reference"|\/work\/client-website"/);
});

test('pricing passes empty offers and suppresses unapproved offer cards', async () => {
  const PricingSnapshot = loadTs('components/sections/pricing-snapshot.tsx', displayMocks).default;
  const PricingPage = loadTs('app/(marketing)/pricing/page.tsx', {
    ...displayMocks,
    './pricing.module.css': {},
    '@/components/sections/pricing-snapshot': PricingSnapshot,
    '@/components/sections/faq-accordion': () => null,
  }).default;
  const snapshot = findElement(await PricingPage(), (node) => node.type === PricingSnapshot);
  assert.ok(snapshot);
  assert.deepEqual(snapshot.props.offers, []);
  const html = renderToStaticMarkup(React.createElement(PricingSnapshot, { offers: [] }));
  assert.doesNotMatch(html, /Launch Website|Landing Page Sprint/);
});

test('case study detail uses explicit classification and shows only labelled media', async () => {
  const asset = { _ref: 'image-test-1920x1080-png' };
  for (const [proofClassification, label, alt] of [
    ['internalConcept', 'Internal concept', undefined],
    ['clientProject', 'Client project', '   '],
    ['clientProject', 'Client project', '  Website project screenshot  '],
  ]) {
    const project = { slug: 'verified', title: 'Verified work', excerpt: 'Verified narrative', proofClassification, mainImage: { asset, alt } };
    const Detail = loadTs('app/(marketing)/work/[slug]/page.tsx', {
      ...displayMocks,
      '@/components/sections/hero': ({ eyebrow }) => React.createElement('p', null, eyebrow),
      '@/lib/sanity/fetch': { getCaseStudyBySlug: async () => project },
      '@/lib/sanity/image': { urlFor: () => ({ url: () => 'https://cdn.sanity.io/images/example.png' }) },
      'next/image': ({ alt, src }) => React.createElement('img', { alt, src }),
      '@/components/ui/rich-text': () => null,
    }).default;
    const html = renderToStaticMarkup(await Detail({ params: Promise.resolve({ slug: project.slug }) }));
    assert.ok(html.includes(`>${label}</p>`));
    if (alt?.trim()) assert.match(html, /<img[^>]+alt="Website project screenshot"/);
    else assert.doesNotMatch(html, /<img\b/);
    assert.doesNotMatch(html, /Documented results|Better conversion|Improved load times|Clean handoff|Next.js|Tailwind/);
  }
});

test('Home renders the standards in order and keeps core content visible without JS', async () => {
  const Home = loadTs('app/(marketing)/page.tsx', {
    '@/components/ui/button': ({ href, children, 'aria-label': label }) =>
      React.createElement('a', { href, 'aria-label': label }, children),
    './flip-label.css': {},
    './home.module.css': {},
    '@/lib/sanity/fetch': { getCaseStudies: async () => [] },
  }).default;
  const html = renderToStaticMarkup(await Home());
  const standards = html.match(/aria-labelledby="standards-title"[^>]*>.*?<ol\b[^>]*\brole="list"[^>]*>(.*?)<\/ol>/s);
  assert.ok(standards, 'standards must render as an ordered list');
  assert.deepEqual(
    [...standards[1].matchAll(/<span\b[^>]*\bdata-standard-title="true"[^>]*>([^<>]+)<\/span>/g)].map((item) => item[1]),
    ['Look Premium', 'Convert Clearly', 'Load Fast', 'Launch Clean', 'Keep Improving'],
  );
  assert.match(html, /<h1[^>]*>A website that reflects/);
  assert.match(html, /<a\b[^>]*href="\/contact"[^>]*>.*?>Send an inquiry/s);
  assert.match(html, /<a\b[^>]*href="#services"[^>]*aria-label="Explore services"/);
  const delivery = html.match(/<noscript>\s*<ol\b[^>]*aria-label="How we build websites"[^>]*>(.*?)<\/ol>\s*<\/noscript>/s);
  assert.ok(delivery, 'delivery stages must be readable without JavaScript');
  assert.deepEqual(
    [...delivery[1].matchAll(/>(Scope &amp; Goals|Content &amp; Structure|Design &amp; Build|QA &amp; Launch|Ongoing Support)<\/p>/g)].map((item) => item[1]),
    ['Scope &amp; Goals', 'Content &amp; Structure', 'Design &amp; Build', 'QA &amp; Launch', 'Ongoing Support'],
  );
  for (const slug of ['marketing-websites', 'landing-pages', 'ongoing-support']) {
    assert.match(html, new RegExp(`<a\\b[^>]*href="/services/${slug}"`));
  }
  assert.doesNotMatch(html, /Case studies are not available|id="work-title"|href="(?:#work|\/work\/[^"]*)"/);
  assert.doesNotMatch(html, /Trusted by industry leaders|Partner logos?|Works with Slack|AI Intelligence/i);
  const comparison = html.match(/<section\b[^>]*id="compare"[^>]*>(.*?)<\/section>/s);
  assert.ok(comparison, 'the comparison must remain separate from approved project proof');
  assert.match(comparison[1], /src="[^"]*before\.webp/);
  assert.match(comparison[1], /src="[^"]*after\.webp/);
  assert.doesNotMatch(html.replace(comparison[0], ''), /<img\b/);
  assert.ok(html.indexOf('id="services"') < html.indexOf('id="compare"'));
  assert.ok(html.indexOf('id="compare"') < html.indexOf('id="process"'));
  const hero = html.match(/<section\b[^>]*aria-labelledby="n3-title"[^>]*>(.*?)<section\b[^>]*aria-labelledby="services-title"/s);
  assert.ok(hero);
  assert.doesNotMatch(hero[1], /After a successful submission|<summary\b|Pause illustration motion/);
});

test('Home keeps approved proof text when its image has no usable alt', async () => {
  const Home = loadTs('app/(marketing)/page.tsx', {
    '@/components/ui/button': displayMocks['@/components/ui/button'],
    './flip-label.css': {},
    './home.module.css': {},
    '@/lib/sanity/fetch': { getCaseStudies: async () => [{
      slug: 'verified', title: 'Verified work', excerpt: 'Verified narrative', proofClassification: 'clientProject',
      mainImage: { asset: { _ref: 'image-test-1920x1080-png' }, alt: '  ' },
    }] },
    '@/lib/sanity/image': { urlFor: () => assert.fail('unused media should not be resolved') },
  }).default;
  const html = renderToStaticMarkup(await Home());
  assert.match(html, /id="work-title"/);
  assert.match(html, /href="#work"[^>]*>View work<\/a>/);
  assert.match(html, /href="\/work"[^>]*>View all work<\/a>/);
  assert.match(html, /href="\/work\/verified"[^>]*>View project/);
  assert.match(html, /Client project/);
  assert.match(html, /Verified narrative/);
  const work = html.match(/<section\b[^>]*id="work"[^>]*>(.*?)<\/section>/s);
  assert.ok(work);
  assert.doesNotMatch(work[1], /<img\b/);
});

test('site origin normalizes HTTP(S) URLs without accepting credentials, queries or fragments', () => {
  process.env.NEXT_PUBLIC_SITE_URL = '  https://EXAMPLE.com:443/deploy/  ';
  const { resolveSiteOrigin, siteOrigin, site } = loadTs('lib/site.ts');
  assert.equal(siteOrigin, 'https://example.com');
  assert.equal(site.url, siteOrigin);
  assert.equal(resolveSiteOrigin('https://example.com/'), 'https://example.com');
  assert.equal(resolveSiteOrigin('http://localhost:3010/'), 'http://localhost:3010');
  for (const invalid of [undefined, '', '  ', 'example.com', '//example.com', 'ftp://example.com',
    'https://user@example.com', 'https://:pass@example.com', 'https://example.com/?a=1',
    'https://example.com/?', 'https://example.com/#anchor', 'https://example.com/#']) {
    assert.equal(resolveSiteOrigin(invalid), 'https://chromapages.com');
  }
});

const rootLayoutMocks = {
  './globals.css': {},
  'next/font/local': ({ variable }) => ({ variable }),
  'next/script': (props) => React.createElement('script', props),
  '@/components/global/skip-link': () => null,
};

test('homepage social cards and structured data share an origin and describe real services', () => {
  process.env.NEXT_PUBLIC_SITE_URL = ' https://example.com/subfolder/ ';
  const siteModule = loadTs('lib/site.ts');
  const marker = '</script><script>example</script>';
  const services = siteModule.services.map((service, index) => index ? service : { ...service, summary: marker });
  const { default: Layout, metadata } = loadTs('app/layout.tsx', {
    ...rootLayoutMocks, '@/lib/site': { ...siteModule, services },
  });
  const home = loadTs('app/(marketing)/page.tsx', {
    '@/lib/sanity/fetch': {}, '@/lib/sanity/image': {},
    './home.module.css': {},
  }).metadata;
  const origin = 'https://example.com';
  assert.equal(metadata.metadataBase.origin, origin);
  for (const { openGraph, twitter } of [metadata, home]) {
    assert.equal(openGraph.url, '/');
    assert.equal(openGraph.title, 'Websites for service businesses | Chromapages');
    assert.deepEqual(openGraph.images, [{
      url: '/og-image.png', width: 1200, height: 630, alt: 'Chromapages — Websites for service businesses',
    }]);
    assert.equal(twitter.title, openGraph.title);
    assert.equal(twitter.card, 'summary_large_image');
    assert.equal(twitter.images[0].url, '/og-image.png');
  }

  const html = renderToStaticMarkup(React.createElement(Layout, null, 'content'));
  const raw = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
  assert.doesNotMatch(raw, /<|ProfessionalService|aggregateRating|"price"|"address"/);
  const [organization, website] = JSON.parse(raw);
  assert.equal(organization['@type'], 'Organization');
  assert.equal(organization['@id'], `${origin}/#organization`);
  assert.equal(organization.url, origin);
  assert.equal(website['@type'], 'WebSite');
  assert.equal(website['@id'], `${origin}/#website`);
  assert.equal(website.url, origin);
  assert.equal(website.publisher['@id'], organization['@id']);
  assert.deepEqual(organization.hasOfferCatalog, {
    '@type': 'OfferCatalog',
    name: 'Website services',
    itemListElement: services.map(({ label, summary, slug }) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: label, description: summary, url: `${origin}/services/${slug}` },
    })),
  });
});

test('GTM is absent for missing, placeholder and malformed IDs', () => {
  for (const id of ['', 'GTM-XXXXXXX', 'GTM-ABC<script>', 'GTM-ABC1234']) {
    process.env.NEXT_PUBLIC_GTM_ID = id;
    const Layout = loadTs('app/layout.tsx', rootLayoutMocks).default;
    const html = renderToStaticMarkup(React.createElement(Layout, null, 'content'));
    assert.equal(html.includes('googletagmanager.com'), id === 'GTM-ABC1234');
  }
});

test('CMS rich text cannot render script URLs', () => {
  const RichText = loadTs('components/ui/rich-text.tsx').default;
  const html = renderToStaticMarkup(React.createElement(RichText, { value: [{
    _type: 'block', _key: 'block', style: 'normal',
    markDefs: [{ _type: 'link', _key: 'unsafe', href: 'javascript:alert(1)' }],
    children: [{ _type: 'span', _key: 'span', text: 'Untrusted link', marks: ['unsafe'] }],
  }] }));
  assert.match(html, /Untrusted link/);
  assert.doesNotMatch(html, /href=|javascript:/);
});
