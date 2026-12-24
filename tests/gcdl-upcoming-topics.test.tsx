import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Gcdl from "../src/certifications/data/google-cloud-digital-leader";
import { CERTS_BY_SLUG } from "../src/certifications/registry";
import { UPCOMING_TOPICS, getUpcomingTopics } from "../src/certifications/upcoming-topics";
import UpcomingTopics, { UPCOMING_TOPICS_COPY } from "../src/components/certification/UpcomingTopics";
import ExamBlueprintCard from "../src/components/certification/ExamBlueprintCard";
import { practiceTopicCoverage } from "../src/lib/practice-topic-coverage";
import { getExamSpecForCert } from "../src/lib/exam-specs";
import { AUDITED_TOPIC_REDIRECTS } from "../src/lib/audited-topic-redirects";

(globalThis as Record<string, unknown>).React = React;
const LANGS = ["it", "en", "fr", "es"] as const;
const SLUG = "google-cloud-digital-leader";
const upcoming = UPCOMING_TOPICS[SLUG];

test("existing topics keep titles, slugs and order; upcoming topics never enter data.topics", () => {
  assert.deepEqual(Gcdl.topics.map((t) => t.slug.it), [
    "trasformazione-digitale-con-google-cloud",
    "innovazione-con-i-dati-e-google-cloud",
    "sicurezza-e-operazioni-con-google-cloud",
  ]);
  assert.deepEqual(Gcdl.topics.map((t) => t.slug.en), [
    "digital-transformation-with-google-cloud",
    "innovation-with-data-and-google-cloud",
    "security-and-operations-with-google-cloud",
  ]);
  const registry = (CERTS_BY_SLUG as Record<string, { topics: ReadonlyArray<unknown> }>)[SLUG];
  assert.equal(registry.topics.length, 3);
  assert.equal(practiceTopicCoverage(SLUG, ["a", "b", "c"], registry.topics).length, 3);
  for (const u of upcoming) assert.ok(!JSON.stringify(Gcdl.topics).includes(u.title.en));
});

test("upcoming entries carry no database ID and are complete in four languages", () => {
  assert.equal(upcoming.length, 2);
  for (const u of upcoming) {
    assert.ok(!("id" in u) && !("topicId" in u) && !("href" in u));
    for (const l of LANGS) {
      assert.ok(u.title[l].trim() && u.summary[l].trim());
      assert.match(u.plannedSlug[l], /^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
    assert.equal(new Set(LANGS.map((l) => u.title[l])).size, 4, "titles must be translated, not copied");
    assert.equal(new Set(LANGS.map((l) => u.summary[l])).size, 4);
  }
});

test("planned slugs do not collide with current topics or audited redirects", () => {
  const redirects = JSON.stringify(AUDITED_TOPIC_REDIRECTS) + fs.readFileSync("src/lib/legacyRedirects.ts", "utf8") + fs.readFileSync("src/middleware.ts", "utf8");
  const current = Gcdl.topics.flatMap((t) => LANGS.map((l) => t.slug[l] as string));
  for (const u of upcoming) for (const l of LANGS) {
    assert.ok(!current.includes(u.plannedSlug[l]));
    assert.ok(!redirects.includes(`/${u.plannedSlug[l]}"`), u.plannedSlug[l]);
  }
});

test("rendered cards: disabled button, label in each language, nothing clickable", () => {
  for (const lang of LANGS) {
    const html = renderToStaticMarkup(createElement(UpcomingTopics, { topics: getUpcomingTopics(SLUG, lang), lang }));
    assert.equal(html.match(/data-upcoming-topic=/g)?.length, 2);
    assert.equal(html.match(/<button[^>]*disabled=""/g)?.length, 2);
    assert.doesNotMatch(html, /<a |href=|onclick|<form/i);
    assert.equal(html.split(`>${UPCOMING_TOPICS_COPY[lang].soon}<`).length - 1, 2);
  }
  assert.deepEqual(LANGS.map((l) => UPCOMING_TOPICS_COPY[l].soon), ["In preparazione", "In preparation", "En préparation", "En preparación"]);
});

test("a topic disappears from the list only once the backend publishes it, and other certifications show nothing", () => {
  for (const lang of LANGS) {
    assert.equal(getUpcomingTopics(SLUG, lang, Gcdl.topics.map((t) => t.slug[lang])).length, 2);
    assert.deepEqual(getUpcomingTopics(SLUG, lang, [upcoming[0].plannedSlug[lang], null, undefined]).map((u) => u.key), ["gcdl-modernization"]);
  }
  for (const slug of Object.keys(CERTS_BY_SLUG)) if (slug !== SLUG) assert.equal(getUpcomingTopics(slug, "it").length, 0, slug);
  assert.equal(renderToStaticMarkup(createElement(UpcomingTopics, { topics: [], lang: "it" })), "");
});

test("blueprint matches the official guide in force since 2026-08-12", () => {
  const b = Gcdl.examBlueprint;
  assert.deepEqual(b.domains.map((d) => d.percentage), [18, 18, 18, 18, 18, 10]);
  for (const lang of LANGS) {
    const html = renderToStaticMarkup(createElement(ExamBlueprintCard, { blueprint: b, lang }));
    for (const d of b.domains) assert.ok(html.includes(d.name));
    assert.doesNotMatch(html, /sostituita|11 agosto/, "no leftover Italian notice in other languages");
  }
});

test("the exam simulation spec matches the backend blueprint (50 questions, 90 minutes)", () => {
  assert.deepEqual(getExamSpecForCert(35, 90), { questions: 50, durationSec: 5400 });
});

test("page copy: four complete languages and SEO lengths", () => {
  for (const l of LANGS) {
    assert.ok(Gcdl.metaDescription[l].length >= 120 && Gcdl.metaDescription[l].length <= 165, `${l} ${Gcdl.metaDescription[l].length}`);
    for (const key of ["learn", "whyChoose", "faq", "guideSections"] as const)
      assert.equal(Gcdl.extraContent[key][l].length, Gcdl.extraContent[key].it.length, `${key} ${l}`);
  }
});
