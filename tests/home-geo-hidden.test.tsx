import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { GEO_COPY, HOME_GEO_ENABLED } from '../src/lib/home-geo';
import type { Locale } from '../src/lib/paths';

// Static image imports are resolved by Next, not by Node.
const nodeRequire = createRequire(import.meta.url);
nodeRequire.extensions['.png'] = (module) => {
  module.exports = { __esModule: true, default: { src: '/logo.png', width: 1, height: 1 } };
};

test('the recommendations section is switched off', () => {
  assert.equal(HOME_GEO_ENABLED, false);
});

for (const lang of ['it', 'en', 'fr', 'es'] as Locale[]) {
  test(`${lang}: homepage renders without the recommendations section, other sections stay`, async () => {
    const { default: Home } = await import('../src/components/home/Home');
    const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
    const html = renderToStaticMarkup(
      <AppRouterContext.Provider value={router}><Home lang={lang} /></AppRouterContext.Provider>,
    );
    assert.ok(!html.includes(GEO_COPY[lang].title));
    assert.ok(!html.includes(GEO_COPY[lang].change));
    assert.ok(!html.includes(GEO_COPY[lang].note));
    assert.ok(html.includes('</header>'));
    // The hero is followed directly by the next block: no leftover wrapper in between.
    assert.match(html, /<\/header><div class="flex flex-col"><div class="md:order-1">/);
  });
}
