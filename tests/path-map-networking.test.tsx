import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CERTS_BY_SLUG } from '../src/certifications/registry';
import NetworkingRoadmapPage, { CONTENT, PATH_SUMMARY } from '../src/components/roadmaps/NetworkingRoadmapPage';
import { deriveAvailability } from '../src/features/paths/availability';
import PathMap from '../src/features/paths/components/PathMap';
import {
  NETWORKING_ENTRY_LABELS,
  NETWORKING_LEVEL_LABELS,
  NETWORKING_PATH,
} from '../src/features/paths/definitions/networking';
import { loadPathData, type PathFetchers } from '../src/features/paths/load';
import { buildNetworkingModel } from '../src/features/paths/networking-model';
import NetworkingPathView from '../src/features/paths/NetworkingPathView';
import type { PathLiveInput, ResourcesInput } from '../src/features/paths/types';
import type { Locale } from '../src/lib/paths';

const LOCALES: Locale[] = ['it', 'en', 'fr', 'es'];

const resources = (questions: number, extra: Partial<ResourcesInput> = {}): ResourcesInput => ({
  quiz: { questionCount: questions },
  reviews: { count: 0 },
  labs: { count: 0 },
  guide: { available: false, slug: null },
  maps: { available: false, mapCount: null },
  ...extra,
});
const full = (questions: number, labs: number, slug: string) =>
  resources(questions, {
    reviews: { count: 10 },
    labs: { count: labs },
    guide: { available: true, slug },
    maps: { available: true, mapCount: 10 },
  });

// Fixture shaped like the public API (values from the 2026-11-30 audit).
const LIVE: PathLiveInput = {
  resources: {
    'networking-foundations': resources(120),
    'cisco-ccst-networking': full(1205, 10, 'ccst-guide'),
    'comptia-network-plus': resources(278),
    ccna: full(1489, 18, 'ccna-guide'),
    'ccnp-enterprise': resources(240),
  },
  jobTracks: {
    'junior-network-technician': { state: 'ok', title: 'Junior Network Technician', description: 'Track', labCount: 28 },
  },
};

const decode = (html: string) =>
  html
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const render = (lang: Locale, live = LIVE) =>
  decode(renderToStaticMarkup(<NetworkingPathView lang={lang} model={buildNetworkingModel(lang, live)} />));
const hrefs = (html: string) => new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]));
const headings = (html: string, level: number) =>
  [...html.matchAll(new RegExp(`<h${level}[^>]*>([\\s\\S]*?)</h${level}>`, 'g'))].map((m) => m[1].replace(/<[^>]+>/g, ''));
const clean = (title: string) => title.replace(/^\p{Extended_Pictographic}️?\s*/u, '');

test('availability is derived from the data, and a failed request is only "unknown"', () => {
  assert.equal(deriveAvailability(null).state, 'unknown');
  assert.equal(deriveAvailability(resources(0)).state, 'no-language');
  assert.equal(deriveAvailability(resources(300)).state, 'quiz-only');
  assert.deepEqual(deriveAvailability(resources(300)).present, ['quiz', 'mock']);
  assert.equal(deriveAvailability(resources(300, { reviews: { count: 2 } })).state, 'available');
  assert.equal(deriveAvailability(full(100, 3, 'g')).state, 'complete');
});

test('the definition is internally consistent and uses registered certifications', () => {
  const ids = NETWORKING_PATH.nodes.map((n) => n.id);
  assert.equal(new Set(ids).size, ids.length);
  const cells = NETWORKING_PATH.nodes.map((n) => `${n.level}:${n.column}`);
  assert.equal(new Set(cells).size, cells.length, 'one node per grid cell');
  const level = (id: string) => NETWORKING_PATH.nodes.find((n) => n.id === id)?.level;
  for (const edge of NETWORKING_PATH.edges) {
    assert.ok(ids.includes(edge.from) && ids.includes(edge.to), `${edge.from}-${edge.to}`);
    assert.ok(Math.abs(level(edge.from)! - level(edge.to)!) <= 1, 'edges join the same or adjacent levels');
  }
  for (const id of [...NETWORKING_PATH.alternatives.flat(), ...NETWORKING_PATH.entryPoints.flatMap((e) => e.nodeIds)]) {
    assert.ok(ids.includes(id), id);
  }
  for (const node of NETWORKING_PATH.nodes) {
    if (node.kind === 'certification') assert.ok(CERTS_BY_SLUG[node.certSlug], node.certSlug);
  }
  for (const lang of LOCALES) {
    assert.equal(NETWORKING_LEVEL_LABELS[lang].length, NETWORKING_PATH.levels.length);
    for (const entry of NETWORKING_PATH.entryPoints) {
      assert.ok(NETWORKING_ENTRY_LABELS[lang][entry.id as 'zero'], `${lang} ${entry.id}`);
    }
  }
});

test('one request per certification and per job track, never one per node', async () => {
  const calls: string[] = [];
  const fetchers: PathFetchers = {
    resources: async (slug, lang) => {
      calls.push(`resources:${slug}:${lang}`);
      return resources(1);
    },
    jobTrack: async (lang, slug) => {
      calls.push(`track:${slug}:${lang}`);
      return { track: { title: 'T', description: 'D' }, labCount: 28 };
    },
  };
  await loadPathData(NETWORKING_PATH, 'fr', fetchers);
  assert.equal(calls.length, 6);
  assert.equal(new Set(calls).size, 6);
});

test('failures degrade to unknown; a missing track is not linked', async () => {
  const failing: PathFetchers = {
    resources: async () => { throw new Error('429'); },
    jobTrack: async () => { throw new Error('503'); },
  };
  const unknown = buildNetworkingModel('it', await loadPathData(NETWORKING_PATH, 'it', failing));
  const ccna = unknown.nodes.find((n) => n.id === 'ccna')!;
  assert.equal(ccna.availability?.state, 'unknown');
  assert.equal(ccna.resources.length, 0);
  assert.ok(ccna.links.some((l) => l.href === '/it/quiz/ccna'), 'still reachable');
  assert.equal(unknown.nodes.find((n) => n.id === 'job')!.links.length, 1);

  const missing = await loadPathData(NETWORKING_PATH, 'it', { resources: async () => null, jobTrack: async () => null });
  assert.equal(buildNetworkingModel('it', missing).nodes.find((n) => n.id === 'job')!.links.length, 0);
});

test('a language without questions offers no quiz or mock exam link', () => {
  const live: PathLiveInput = { ...LIVE, resources: { ...LIVE.resources, 'ccnp-enterprise': resources(0) } };
  const node = buildNetworkingModel('fr', live).nodes.find((n) => n.id === 'ccnp')!;
  assert.equal(node.availability?.state, 'no-language');
  assert.ok(!node.links.some((l) => l.href.includes('/quiz/')));
  assert.ok(!node.resources.some((r) => r.href?.includes('/quiz/')));
});

for (const lang of LOCALES) {
  test(`${lang}: published headings and editorial text are all in the server HTML`, () => {
    const html = render(lang);
    const t = CONTENT[lang];
    assert.deepEqual(headings(html, 1), [t.title]);
    const expectedH2 = [...t.levels.map((l) => clean(l.title)), t.salaryTitle, t.compareTitle, t.faqTitle, t.finalCtaTitle];
    for (const heading of expectedH2) assert.ok(headings(html, 2).includes(heading), heading);

    const texts: string[] = [
      t.subtitle, t.intro, t.ctaPrimary, t.ctaSecondary, t.certCta, t.practiceCta, t.goalLabel,
      t.salaryIntro, t.salaryDisclaimer, t.compareIntro, t.compareLeftTitle, t.compareRightTitle,
      t.compareRecommendationTitle, t.compareRecommendationBody, t.finalCtaBody,
      ...t.salaryRanges.flatMap((r) => [r.label, r.range]),
      ...t.compareRows.flatMap((r) => [r.label, r.left, r.right]),
      ...t.faq.flatMap((f) => [f.q, f.a]),
      ...t.levels.flatMap((l) => [
        l.body, l.goal ?? '', l.reality ?? '', l.ctaPrimaryText ?? '', l.ctaSecondaryText ?? '',
        ...(l.recommended ?? []), ...(l.mistakes ?? []), ...(l.outcomes ?? []),
      ]),
      PATH_SUMMARY[lang].label, ...PATH_SUMMARY[lang].steps.map((s) => s.label),
    ];
    for (const text of texts.filter(Boolean)) assert.ok(html.includes(text), `missing: ${text}`);
    assert.doesNotMatch(html, /[�\p{Surrogate}]/u);
  });

  test(`${lang}: every link of the previous page is still there`, () => {
    const previous = hrefs(decode(renderToStaticMarkup(<NetworkingRoadmapPage lang={lang} />)));
    const next = hrefs(render(lang));
    for (const href of previous) assert.ok(next.has(href), href);
    assert.ok(next.has(`/${lang}/study-path/ccna`));
    assert.ok(next.has(lang === 'en' ? '/interactive-labs/job-tracks/junior-network-technician' : `/${lang}/interactive-labs/job-tracks/junior-network-technician`));
    assert.ok(next.has(lang === 'en' ? '/roadmap-cloud' : `/${lang}/roadmap-cloud`));
  });

  test(`${lang}: nine nodes, details closed by default and readable without JavaScript`, () => {
    const html = render(lang);
    assert.equal((html.match(/data-node="/g) ?? []).length, 9);
    const details = [...html.matchAll(/<div id="node-([a-z]+)" data-detail="\1" class="([^"]+)"/g)];
    assert.equal(details.length, 7, 'exit nodes have no details');
    for (const [, id, className] of details) {
      assert.match(className, /\bhidden target:block\b/, id);
      assert.ok(html.includes(`href="#node-${id}"`), id);
    }
    assert.equal((html.match(/data-edge="/g) ?? []).length, NETWORKING_PATH.edges.length);
    // CCNA exposes its six resources; Network+ marks four of them unavailable.
    assert.match(html, /data-resource="labs" data-present="true"/);
    assert.match(html, /data-resource="labs" data-present="false"/);
  });
}

test('selecting a node opens its details, selecting it again or closing hides them', async () => {
  const { create, act } = await import('react-test-renderer');
  const saved = { window: (globalThis as any).window, document: (globalThis as any).document, self: (globalThis as any).self };
  const listeners = new Map<string, (e: any) => void>();
  // next/link schedules prefetch observers through `self`.
  (globalThis as any).self = { setTimeout: () => 0, clearTimeout: () => {} };
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).window = {
    location: { hash: '' },
    matchMedia: () => ({ matches: true }),
    addEventListener: (type: string, fn: (e: any) => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
  };
  (globalThis as any).document = { getElementById: () => null };
  try {
    let root: any;
    await act(async () => { root = create(<PathMap model={buildNetworkingModel('it', LIVE)} />); });
    const host = (predicate: (p: any) => boolean) =>
      root.root.findAll((n: any) => typeof n.type === 'string' && predicate(n.props));
    const detail = (id: string) => host((p) => p['data-detail'] === id)[0].props.className as string;
    const trigger = (id: string) => host((p) => p.id === `trigger-${id}`)[0];
    const panelText = () => JSON.stringify(host((p) => p['data-panel'] !== undefined)[0].children.map(String));
    const panelNodes = () => host((p) => p['data-panel'] !== undefined)[0].findAll((n: any) => n.props['data-resource-row']).length;
    const click = async (node: any) => act(async () => { node.props.onClick({ preventDefault() {} }); });

    assert.match(detail('ccna'), /^scroll-mt-32 pt-2 hidden$/);
    assert.equal(trigger('ccna').props['aria-expanded'], false);
    assert.equal(panelNodes(), 0);

    await click(trigger('ccna'));
    assert.match(detail('ccna'), /\bblock lg:hidden\b/);
    assert.equal(trigger('ccna').props['aria-expanded'], true);
    assert.equal(panelNodes(), 6, 'panel lists the six resources');
    assert.ok(panelText());

    await click(trigger('ccst'));
    assert.match(detail('ccna'), / hidden$/, 'one node open at a time');
    assert.match(detail('ccst'), /\bblock lg:hidden\b/);

    await click(trigger('ccst'));
    assert.match(detail('ccst'), / hidden$/);

    await click(trigger('study'));
    await act(async () => { listeners.get('keydown')!({ key: 'Escape' }); });
    assert.match(detail('study'), / hidden$/, 'Escape closes');

    await click(host((p) => p['data-entry'] === 'basics')[0]);
    assert.equal(host((p) => p['data-entry'] === 'basics')[0].props['aria-current'], 'true');
    await act(async () => { root.unmount(); });
  } finally {
    (globalThis as any).self = saved.self;
    (globalThis as any).window = saved.window;
    (globalThis as any).document = saved.document;
  }
});
