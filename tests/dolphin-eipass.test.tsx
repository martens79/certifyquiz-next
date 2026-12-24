// Dolphin EIPASS (7 Moduli User + Standard): card features, names, Italian-only scope and study links.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packageFeatures, packageDisplayName } from "../src/lib/commercial-packages";
import {
  EIPASS_STANDARD_LANDING_PATH,
  EIPASS_STANDARD_PACKAGE_NAME,
  EIPASS_STANDARD_PACKAGE_SCOPE_NOTE,
  isPackageCertificationOfferedInLang,
  packageStudyHref,
} from "../src/lib/eipass-standard";
import { EIPASS_USER_COPY } from "../src/lib/eipass-user-release";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("EIPASS Dolphin Study does not claim optional resources without includedResources", () => {
  const counts = { questionCount: 990, guidePages: 40, mapPages: 12 };
  assert.deepEqual(packageFeatures("dolphin-study", counts, "it", null, true), [
    "Banca domande completa: 990 domande", "Spiegazioni complete senza limiti",
  ]);
  const full = ["explanation", "guide", "map", "progress", "quiz", "review"];
  assert.deepEqual(packageFeatures("dolphin-study", counts, "it", full, true), [
    "Banca domande completa: 990 domande", "Spiegazioni complete senza limiti", "Ripassi per argomento",
    "Guida PDF · 40 pagine", "Mappe concettuali · 12 pagine",
  ]);
});

test("packageFeatures with includedResources: no review, guide or map promised when not included", () => {
  const counts = { questionCount: 350, guidePages: 40, mapPages: 12 };
  assert.deepEqual(packageFeatures("dolphin-study", counts, "it", ["explanation", "progress", "quiz"], true), [
    "Banca domande completa: 350 domande", "Spiegazioni complete senza limiti",
  ]);
  assert.deepEqual(packageFeatures("dolphin-study", {}, "it", ["explanation", "progress", "quiz", "review"], true), [
    "Banca domande completa", "Spiegazioni complete senza limiti", "Ripassi per argomento",
  ]);
});

test("names keep the two EIPASS paths distinct", () => {
  assert.equal(packageDisplayName("dolphin-study", EIPASS_STANDARD_PACKAGE_NAME, "it"), "Dolphin Study · EIPASS Standard");
  for (const lang of ["it", "en", "fr", "es"] as const) {
    assert.equal(packageDisplayName("dolphin-study", EIPASS_USER_COPY.name[lang], lang), "Dolphin Study · EIPASS 7 Moduli User");
    assert.match(EIPASS_USER_COPY.packageNote[lang], /EIPASS Standard \/ CIAD/);
    assert.match(EIPASS_USER_COPY.packageNote[lang], /italian|italiano|italien/i, `${lang} package note states guide/map language`);
  }
  assert.match(EIPASS_STANDARD_PACKAGE_SCOPE_NOTE, /Solo in italiano/);
  assert.match(EIPASS_STANDARD_PACKAGE_SCOPE_NOTE, /guide PDF e mappe concettuali incluse sono disponibili esclusivamente in italiano/i);
  assert.match(EIPASS_STANDARD_PACKAGE_SCOPE_NOTE, /distinto da EIPASS 7 Moduli User/);
  assert.doesNotMatch(EIPASS_STANDARD_PACKAGE_SCOPE_NOTE, /garanti|completa|tutto il programma/i);
});

test("guide and map counts come from resource metadata and appear only when included", () => {
  const userCounts = { guidePages: 72, mapPages: 11 };
  assert.deepEqual(packageFeatures("dolphin-study", userCounts, "en", ["guide", "map"], true), [
    "Complete question bank", "Unlimited full explanations", "PDF guide · 72 pages", "Concept maps · 11 pages",
  ]);
  const standardCounts = { guidePages: 78, mapPages: 11 };
  assert.deepEqual(packageFeatures("dolphin-study", standardCounts, "it", ["guide", "map"], true), [
    "Banca domande completa", "Spiegazioni complete senza limiti", "Guida PDF · 78 pagine", "Mappe concettuali · 11 pagine",
  ]);
});

test("EIPASS: packages promoted only in IT (Standard) and IT/EN (User), study link to the landing (its /quiz route is 404)", () => {
  assert.equal(isPackageCertificationOfferedInLang("eipass-standard", "it"), true);
  for (const lang of ["en", "fr", "es"]) assert.equal(isPackageCertificationOfferedInLang("eipass-standard", lang), false);
  assert.equal(isPackageCertificationOfferedInLang("eipass", "it"), true);
  assert.equal(isPackageCertificationOfferedInLang("eipass", "en"), true);
  assert.equal(isPackageCertificationOfferedInLang("eipass", "fr"), false);
  assert.equal(isPackageCertificationOfferedInLang("eipass", "es"), false);
  for (const lang of ["it", "en", "fr", "es"]) assert.equal(isPackageCertificationOfferedInLang("ccna", lang), true, "other packages unchanged");
  assert.equal(packageStudyHref("/it", "eipass-standard"), EIPASS_STANDARD_LANDING_PATH);
  assert.equal(packageStudyHref("", "eipass-standard"), EIPASS_STANDARD_LANDING_PATH);
  assert.equal(packageStudyHref("/it", "eipass"), "/it/quiz/eipass");
  assert.equal(packageStudyHref("", "ccna"), "/quiz/ccna");
});

test("wiring: card uses includedResources, upsell filters by language, profile/success use the study link", () => {
  const card = read("../src/components/certification/CertificationPackageOffers.tsx");
  assert.match(card, /packageFeatures\(o\.productCode, counts, lang, o\.includedResources, requireIncludedResources\)/);
  assert.match(card, /guidePages: offerResources\?\.guide\?\.pageCount/);
  assert.match(card, /mapPages: offerResources\?\.maps\?\.pageCount/);
  assert.match(card, /Dolphin Study/);
  assert.match(card, /hasDolphinBadge \? certificationName : packageDisplayName\(o\.productCode, certificationName, lang\)/, "EIPASS badge avoids duplicating the brand in its heading");
  assert.match(card, /\/certifications\/\$\{encodeURIComponent\(certificationSlug\)\}\/resources\?lang=\$\{lang\}/);
  const gate = card.search(/if \(!isPackageCertificationOfferedInLang\(props\.certificationSlug, props\.lang\)\) return null;/);
  assert.ok(gate > 0 && gate < card.indexOf("<CertificationPackageOffersInner"), "card hidden (no offer fetch, no checkout) outside the commercial languages");
  const upsell = read("../src/app/(marketing)/pricing/PackagesUpsell.tsx");
  assert.match(upsell, /\.filter\(\(c: Cert\) => isPackageCertificationOfferedInLang\(c\.slug, lang\)\)/);
  const mine = read("../src/components/profile/MyPackages.tsx");
  assert.match(mine, /packageStudyHref\(quizPrefix,x\.certification_slug\)/);
  assert.match(mine, /x\.tier==="dolphin-study"&&!isEipassStandardSlug\(x\.certification_slug\)/, "no 'Passa a Complete' for Standard (no Octopus)");
  assert.match(read("../src/components/packages/PackageSuccess.tsx"), /packageStudyHref\(prefix,data\.certification_slug\)/);
  const page = read("../src/components/CertificationPage.tsx");
  assert.match(page, /certificationName=\{data\.slug === "eipass" \? EIPASS_USER_COPY\.name\[lang\] : isIcdlSlug\(data\.slug\)/);
});
