import assert from "node:assert/strict";
import test from "node:test";
import { CERTS_BY_SLUG } from "../src/certifications/data/index.ts";

const locales = ["it", "en", "fr", "es"] as const;
const networkPlus = CERTS_BY_SLUG["comptia-network-plus"];

test("Network+ is registered with complete localized landing data", () => {
  assert.ok(networkPlus);
  assert.equal(networkPlus.slug, "comptia-network-plus");

  for (const locale of locales) {
    assert.ok(networkPlus.title[locale].trim());
    assert.ok(networkPlus.description[locale].trim());
    assert.ok(networkPlus.metaTitle?.[locale].trim());
    assert.ok(networkPlus.metaDescription?.[locale].trim());
    assert.ok(networkPlus.quizRoute[locale].trim());
    assert.ok(networkPlus.backRoute[locale].trim());
  }

  for (const topic of networkPlus.topics) {
    for (const locale of locales) {
      assert.ok(topic.title[locale].trim());
      assert.ok(topic.slug[locale].trim());
    }
  }
});

test("Network+ N10-009 blueprint uses the official domain weighting", () => {
  const domains = networkPlus.examBlueprint?.domains ?? [];

  assert.deepEqual(
    domains.map(({ name, percentage }) => [name, percentage]),
    [
      ["Networking Concepts", 23],
      ["Network Implementation", 20],
      ["Network Operations", 19],
      ["Network Security", 14],
      ["Network Troubleshooting", 24],
    ],
  );
  assert.equal(domains.reduce((total, domain) => total + domain.percentage, 0), 100);
});
