// Stage titles carry a coloured-circle prefix in the roadmap data. The card strips it.
// Most of those emoji are two UTF-16 code units: a character class without the `u`
// flag removes only the first one and leaves a broken character on the page.
import assert from 'node:assert/strict';
import test from 'node:test';
import React, { type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import RoadmapStepCard from '../src/components/roadmaps/RoadmapStepCard';
import AIRoadmapPage from '../src/components/roadmaps/AIRoadmapPage';
import CloudRoadmapPage from '../src/components/roadmaps/CloudRoadmapPage';
import CybersecurityRoadmapPage from '../src/components/roadmaps/CybersecurityRoadmapPage';
import DataAnalyticsRoadmapPage from '../src/components/roadmaps/DataAnalyticsRoadmapPage';
import DatabasesRoadmapPage from '../src/components/roadmaps/DatabasesRoadmapPage';
import FundamentalsRoadmapPage from '../src/components/roadmaps/FundamentalsRoadmapPage';
import ManagementRoadmapPage from '../src/components/roadmaps/ManagementRoadmapPage';
import NetworkingRoadmapPage from '../src/components/roadmaps/NetworkingRoadmapPage';
import ProgrammingRoadmapPage from '../src/components/roadmaps/ProgrammingRoadmapPage';
import VirtualizationRoadmapPage from '../src/components/roadmaps/VirtualizationRoadmapPage';
import type { Locale } from '../src/lib/paths';

const PREFIXES = ['🟢', '🟡', '🟠', '🔴', '🔵', '🟣', '⚫', '⚪'];
const LOCALES: Locale[] = ['it', 'en', 'fr', 'es'];
const BROKEN = /[�\p{Surrogate}]/u;

const PAGES: Record<string, ComponentType<{ lang: Locale }>> = {
  ai: AIRoadmapPage,
  cloud: CloudRoadmapPage,
  cybersecurity: CybersecurityRoadmapPage,
  'data-analytics': DataAnalyticsRoadmapPage,
  databases: DatabasesRoadmapPage,
  fundamentals: FundamentalsRoadmapPage,
  management: ManagementRoadmapPage,
  networking: NetworkingRoadmapPage,
  programming: ProgrammingRoadmapPage,
  virtualization: VirtualizationRoadmapPage,
};

function renderTitle(title: string) {
  const html = renderToStaticMarkup(
    <RoadmapStepCard
      level={{ title, body: 'body' }}
      index={0}
      lang="en"
      quizHref={() => '/quiz'}
      certHref={() => '/cert'}
      goalLabel="Goal"
      practiceCta="Practice"
      certCta="Certification"
    />,
  );
  const heading = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
  assert.ok(heading, 'the card renders a heading');
  return heading[1];
}

for (const prefix of PREFIXES) {
  test(`step card removes the whole ${prefix} prefix`, () => {
    assert.equal(renderTitle(`${prefix} Level 0`), 'Level 0');
  });
}

test('step card leaves titles without a prefix untouched', () => {
  assert.equal(renderTitle('Level 4'), 'Level 4');
});

for (const [name, Page] of Object.entries(PAGES)) {
  for (const lang of LOCALES) {
    test(`${name} roadmap (${lang}): stage headings are clean`, () => {
      const html = renderToStaticMarkup(<Page lang={lang} />);
      const cards = html.match(/<article[\s\S]*?<\/article>/g) ?? [];
      const headings = cards.flatMap((card) => card.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) ?? []);
      assert.ok(headings.length > 0, 'at least one stage heading');
      for (const heading of headings) {
        const text = heading.replace(/<[^>]+>/g, '');
        assert.doesNotMatch(text, BROKEN, text);
        assert.match(text, /^[\p{L}\p{N}]/u, text);
      }
    });
  }
}
