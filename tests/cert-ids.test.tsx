import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { CERTS } from "../src/certifications/registry";
import { IDS_BY_SLUG as registryIds } from "../src/certifications/data";
import { IDS_BY_SLUG, CERT_ID_BY_SLUG, CERT_SLUG_BY_ID, getCertSlugById } from "../src/lib/cert-ids";
import { CERT_ID_BY_SLUG as legacyForward, CERT_SLUG_BY_ID as legacyReverse } from "../src/lib/certs";

const entries = (value: Record<string, unknown>) => Object.entries(value).sort(([a], [b]) => a.localeCompare(b));

test("lightweight ID maps match all numeric IDs in the editorial registry", () => {
  const known = CERTS.filter(c => typeof c.id === "number");
  const forward = Object.fromEntries(known.map(c => [c.slug, c.id]));
  const reverse = Object.fromEntries(known.map(c => [c.id, c.slug]));
  assert.equal(new Set(known.map(c => c.id)).size, known.length, "duplicate canonical DB ID");
  if (forward["security-plus"] != null) forward["comptia-security-plus"] = forward["security-plus"];
  if (forward["cisco-ccst-security"] != null) forward["cisco-ccst-cybersecurity"] = forward["cisco-ccst-security"];
  assert.equal(registryIds, IDS_BY_SLUG, "one shared ID overlay object");
  assert.deepEqual(entries(CERT_ID_BY_SLUG), entries(forward));
  assert.deepEqual(entries(CERT_SLUG_BY_ID), entries(reverse));
  assert.deepEqual(entries(CERT_ID_BY_SLUG), entries(legacyForward));
  assert.deepEqual(entries(CERT_SLUG_BY_ID), entries(legacyReverse));
  for (const c of known) assert.equal(getCertSlugById(c.id!), c.slug);
});

test("canonical and legacy lookup behavior is preserved; unmapped IDs do not create an undefined key", () => {
  assert.equal(CERT_ID_BY_SLUG["comptia-security-plus"], CERT_ID_BY_SLUG["security-plus"]);
  assert.equal(CERT_ID_BY_SLUG["cisco-ccst-cybersecurity"], 34);
  assert.equal(getCertSlugById(34), "cisco-ccst-cybersecurity");
  assert.equal(getCertSlugById(4), "icdl");
  assert.equal(getCertSlugById(11), "comptia-network-plus");
  assert.equal(getCertSlugById(18), "csharp");
  assert.equal(getCertSlugById(24), "microsoft-ai");
  assert.equal(CERT_ID_BY_SLUG["cisco-ccst-security"], undefined, "retain existing backend slug fallback");
  assert.equal(CERT_ID_BY_SLUG["eipass-standard"], undefined, "registry intentionally has no static ID; preserve launch gates");
  assert.equal(CERT_ID_BY_SLUG["salesforce-platform-administrator"], undefined, "preserve backend lookup for dynamic DB ID");
  assert.equal(Object.hasOwn(CERT_SLUG_BY_ID, "undefined"), false);
  assert.equal(Object.hasOwn(legacyReverse, "undefined"), false);
  assert.equal(getCertSlugById(-1), null);
});

test("quiz entry points import only the lightweight ID module", () => {
  const root = process.cwd();
  const moduleSource = readFileSync(root + "/src/lib/cert-ids.ts", "utf8");
  assert.doesNotMatch(moduleSource, /^\s*import\s/m);
  for (const path of [
    "src/app/[lang]/quiz/topic/[topicId]/QuizTopicClient.tsx",
    "src/app/[lang]/quiz/[slug]/mixed/page.tsx",
    "src/app/[lang]/quiz/[slug]/mock-exam/page.tsx",
  ]) {
    const source = readFileSync(root + "/" + path, "utf8");
    assert.match(source, /from ["']@\/lib\/cert-ids["']/);
    assert.doesNotMatch(source, /from ["']@\/lib\/certs["']/);
  }
});
