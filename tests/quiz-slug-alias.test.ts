import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  CERT_ID_BY_SLUG,
  getQuizCertId,
  resolveQuizCertSlug,
} from "../src/lib/cert-ids.ts";

test("network-plus resolves to the canonical Network+ quiz id", () => {
  assert.equal(resolveQuizCertSlug("network-plus"), "comptia-network-plus");
  assert.equal(getQuizCertId("network-plus"), 11);
  assert.equal(getQuizCertId("comptia-network-plus"), 11);
  // Trim/case robusti come il resto dei resolver di slug.
  assert.equal(resolveQuizCertSlug("  Network-Plus  "), "comptia-network-plus");
});

test("canonical and historical overlay-only maps are not modified", () => {
  // L'alias resta volutamente fuori da CERT_ID_BY_SLUG: il fallback storico
  // per gli altri overlay-only (ecdl, csharp, ...) non deve cambiare.
  assert.equal(CERT_ID_BY_SLUG["network-plus"], undefined);
  assert.equal(getQuizCertId("ecdl"), undefined);
  assert.equal(getQuizCertId("microsoft-csharp"), undefined);
  assert.equal(getQuizCertId("microsoft-ai-fundamentals"), undefined);
  assert.equal(getQuizCertId("cisco-ccst-security"), undefined);
  assert.equal(getQuizCertId("cisco-ccst-cybersecurity"), 34);
  assert.equal(getQuizCertId("certificazione-inesistente"), undefined);
});

test("landing quiz CTAs resolve network-plus to the canonical slug", () => {
  const source = readFileSync(`${process.cwd()}/src/app/[lang]/quiz/[slug]/page.tsx`, "utf8");
  assert.match(source, /resolveQuizCertSlug/);
  assert.match(source, /return resolveQuizCertSlug\(ALIASES\[input\] \?\? input\)/);
});

test("mixed and mock-exam runtime pages use the alias resolver and canonical analytics slug", () => {
  for (const path of [
    "src/app/[lang]/quiz/[slug]/mixed/page.tsx",
    "src/app/[lang]/quiz/[slug]/mock-exam/page.tsx",
  ]) {
    const source = readFileSync(`${process.cwd()}/${path}`, "utf8");
    assert.match(source, /getQuizCertId/);
    assert.match(source, /resolveQuizCertSlug/);
    assert.match(source, /certificationSlug: resolvedSlug/);
    assert.doesNotMatch(source, /CERT_ID_BY_SLUG\[currentSlug\]/);
  }
});

test("direct alias metadata points canonical to the canonical quiz route", () => {
  for (const path of [
    "src/app/[lang]/quiz/[slug]/mixed/layout.tsx",
    "src/app/[lang]/quiz/[slug]/mock-exam/layout.tsx",
  ]) {
    const source = readFileSync(`${process.cwd()}/${path}`, "utf8");
    assert.match(source, /resolveQuizCertSlug\(slug\)/);
  }
});
