const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./load-ts.cjs');

const { Reveal2 } = loadTs('components/ui/reveal2.tsx', {
  'next/image': ({ src, alt }) => React.createElement('img', { src, alt }),
});

test('horizontal comparison clamps out-of-range initial values to fully reveal one image', () => {
  for (const [initialPosition, value, clip] of [[-20, 0, 'inset(0 100% 0 0)'], [130, 100, 'inset(0 0% 0 0)']]) {
    const html = renderToStaticMarkup(React.createElement(Reveal2, { initialPosition }));
    assert.match(html, new RegExp(`value="${value}"`));
    assert.ok(html.includes(`clip-path:${clip}`));
  }
});

test('vertical comparison clips from the bottom and recovers a non-finite initial value', () => {
  const html = renderToStaticMarkup(React.createElement(Reveal2, { orientation: 'vertical', initialPosition: NaN }));
  assert.match(html, /clip-path:inset\(0 0 50% 0\)/);
  assert.match(html, /aria-orientation="vertical"/);
  assert.match(html, /writing-mode:vertical-lr/);
  assert.match(html, /value="50"/);
});
