import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CONTENT_UPDATES,
  contentBadgeLabels,
  FEATURE_LAUNCHES,
  isFeatureNew,
  parseRemoteUpdates,
  getActiveContentBadge,
  getActiveContentBadges,
  type ContentUpdate,
} from "../src/lib/content-update-badges";
import ContentUpdateBadge from "../src/components/certification/ContentUpdateBadge";

const base: ContentUpdate = { slug: "network-plus", name: "Network+", type: "new_question_bank", enabled: true, publishedAt: "2026-12-10", evidence: "test" };
const at = (iso: string) => new Date(iso);
const get = (u: Partial<ContentUpdate>, now: string, lang: "it" | "en" | "fr" | "es" = "it") =>
  getActiveContentBadge("network-plus", lang, at(now), [{ ...base, ...u }]);

test("visible from publication day for 30 days, then expires", () => {
  assert.equal(get({}, "2026-12-09T23:59:59Z"), null);
  assert.ok(get({}, "2026-12-10T00:00:00Z"));
  assert.ok(get({}, "2027-01-08T23:59:59Z"));
  assert.equal(get({}, "2027-01-09T00:00:00Z"), null);
});

test("explicit expiry, manual disable, missing or invalid date", () => {
  assert.equal(get({ expiresAt: "2026-12-12" }, "2026-12-12T00:00:00Z"), null);
  assert.equal(get({ enabled: false }, "2026-12-11T00:00:00Z"), null);
  assert.equal(get({ publishedAt: null }, "2026-12-11T00:00:00Z"), null);
  assert.equal(get({ publishedAt: "2026-02-31" }, "2026-03-05T00:00:00Z"), null);
  assert.equal(get({ expiresAt: "soon" }, "2026-12-11T00:00:00Z"), null);
});

test("type and verified-count labels in the four languages", () => {
  const now = "2026-12-11T00:00:00Z";
  assert.deepEqual(
    (["it", "en", "fr", "es"] as const).map((l) => get({}, now, l)!.label),
    ["Nuovo banco domande", "New question bank", "Nouvelle banque de questions", "Nuevo banco de preguntas"],
  );
  assert.deepEqual(
    (["it", "en", "fr", "es"] as const).map((l) => get({ verifiedQuestionCount: 500 }, now, l)!.label),
    ["Ora con 500 domande!", "Now with 500 questions!", "Désormais 500 questions !", "¡Ahora con 500 preguntas!"],
  );
});

test("language scope, slug aliases and one badge per certification", () => {
  const now = at("2026-12-20T00:00:00Z");
  assert.equal(get({ languages: ["it"] }, "2026-12-11T00:00:00Z", "en"), null);
  assert.ok(getActiveContentBadge("comptia-network-plus", "it", now, [base]));
  const two = [base, { ...base, slug: "comptia-network-plus", type: "new_guides_maps" as const, publishedAt: "2026-12-15" }];
  const all = getActiveContentBadges("it", now, two);
  assert.equal(all.length, 1);
  assert.equal(all[0].type, "new_guides_maps");
});

test("Network+: substantial update from 2026-12-17, 30 days, in all four languages", () => {
  const labels = (["it", "en", "fr", "es"] as const).map((l) => getActiveContentBadge("network-plus", l, at("2026-12-17T00:00:00Z"))!.label);
  assert.deepEqual(labels, ["Contenuti aggiornati", "Updated content", "Contenu mis à jour", "Contenido actualizado"]);
  assert.equal(getActiveContentBadge("network-plus", "it", at("2026-12-16T23:59:59Z")), null);
  assert.ok(getActiveContentBadge("network-plus", "it", at("2027-01-15T23:59:59Z")));
  assert.equal(getActiveContentBadge("network-plus", "it", at("2027-01-16T00:00:00Z")), null);
});

test("feature NEW labels expire 30 days after publication", () => {
  for (const key of Object.keys(FEATURE_LAUNCHES) as Array<keyof typeof FEATURE_LAUNCHES>) {
    const start = Date.parse(`${FEATURE_LAUNCHES[key]}T00:00:00Z`);
    assert.equal(isFeatureNew(key, new Date(start - 1)), false, key);
    assert.equal(isFeatureNew(key, new Date(start)), true, key);
    assert.equal(isFeatureNew(key, new Date(start + 30 * 86_400_000)), false, key);
    assert.equal(isFeatureNew(key, at("2026-12-17T12:00:00Z")), false, key);
  }
});

test("unconfirmed publication date keeps AZ-802 off", () => {
  assert.equal(getActiveContentBadge("az-802", "it", at("2026-12-17T12:00:00Z")), null);
});

test("resource filter: catalogs only show updates that touched them", () => {
  const now = at("2026-12-17T12:00:00Z");
  const guides = contentBadgeLabels("en", "guides", CONTENT_UPDATES, now);
  const maps = contentBadgeLabels("en", "maps", CONTENT_UPDATES, now);
  assert.ok(guides["icdl"] && !maps["icdl"]);
  assert.ok(maps["aws-cloud-practitioner"] && !guides["aws-cloud-practitioner"]);
  assert.equal(maps["aws-cloud-practitioner"], "New mind maps");
  assert.ok(guides["network-plus"] && maps["network-plus"]);
});

test("remote publications: valid rows light up, invalid rows are ignored", () => {
  const row = { slug: "dp-900-azure-data-fundamentals", name: "DP-900", type: "new_guides_maps", resources: "guides,maps", languages: "it,en,fr,es", published_at: "2026-12-20" };
  const updates = parseRemoteUpdates({ items: [row, { ...row, type: "nope" }, { ...row, published_at: "soon" }, { ...row, languages: "" }, null] });
  assert.equal(updates.length, 1);
  assert.equal(getActiveContentBadge(row.slug, "fr", at("2026-12-19T00:00:00Z"), updates), null);
  assert.ok(getActiveContentBadge(row.slug, "fr", at("2026-12-20T00:00:00Z"), updates));
  assert.equal(getActiveContentBadge(row.slug, "fr", at("2027-01-19T00:00:00Z"), updates), null);
  assert.deepEqual(parseRemoteUpdates({ error: "x" }), []);
});

test("every enabled entry has a publication date and evidence", () => {
  for (const u of CONTENT_UPDATES.filter((x) => x.enabled)) {
    assert.match(u.publishedAt ?? "", /^\d{4}-\d{2}-\d{2}$/, u.slug);
    assert.ok(u.evidence.length > 20, u.slug);
  }
});

test("active badges per language on 2026-12-06 and their expiry", () => {
  const summary = (lang: "it" | "en" | "fr" | "es", now: string) =>
    getActiveContentBadges(lang, at(now)).map((b) => `${b.slug}:${b.type}`).sort();
  const aws = "aws-cloud-practitioner:new_maps";
  const net = "network-plus:updated_content";
  const pl = "pl-300-power-bi-data-analyst:new_guides_maps";
  assert.deepEqual(summary("it", "2026-12-06T12:00:00Z"), [aws, "eipass-standard:new_guides_maps", "eipass:new_guides_maps"]);
  for (const lang of ["en", "fr", "es"] as const) assert.deepEqual(summary(lang, "2026-12-06T12:00:00Z"), [aws, "icdl:updated_content"]);
  assert.deepEqual(summary("en", "2026-12-26T00:00:00Z"), [aws, net, pl]);
  assert.deepEqual(summary("it", "2027-01-06T00:00:00Z"), [net]);
  assert.deepEqual(summary("it", "2027-01-16T00:00:00Z"), []);
  assert.equal(getActiveContentBadge("ecdl", "fr", at("2026-12-06T12:00:00Z"))?.slug, "icdl");
  for (const slug of ["ccna", "az-802", "network-plus"]) {
    for (const lang of ["it", "en", "fr", "es"] as const) assert.equal(getActiveContentBadge(slug, lang, at("2026-12-06T12:00:00Z")), null, slug);
  }
});

test("PL-300 guides and maps badge: from 2026-12-07 in all four languages, 30 days", () => {
  const slug = "pl-300-power-bi-data-analyst";
  assert.equal(getActiveContentBadge(slug, "it", at("2026-12-06T12:00:00Z")), null);
  for (const lang of ["it", "en", "fr", "es"] as const) {
    const b = getActiveContentBadge(slug, lang, at("2026-12-08T10:00:00Z"));
    assert.equal(b?.type, "new_guides_maps", lang);
    assert.equal(getActiveContentBadge(slug, lang, at("2027-01-06T00:00:00Z")), null, lang);
  }
});

test("badge markup: decorative dot, dark variants only when adaptive", () => {
  const html = renderToStaticMarkup(<ContentUpdateBadge label="Nuove domande" />);
  assert.match(html, /aria-hidden="true" class="cq-update-dot"/);
  assert.match(html, /Nuove domande/);
  assert.doesNotMatch(html, /dark:/);
  assert.match(renderToStaticMarkup(<ContentUpdateBadge label="x" adaptive />), /dark:bg-emerald-950/);
});

test("pulse is finite and disabled with reduced motion", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /animation: cq-update-pulse 2\.4s ease-out 3;/);
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.cq-update-dot::after \{ animation: none; \}/);
});
