// Dolphin PL-300 Study: package name in 4 languages, scope note, card features, promoted in every language.
// Presentation only: the card exists only when the backend returns an active offer (nothing is activated by this change).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packageFeatures, packageDisplayName, accessValidityLabel, oneTimePaymentLabel } from "../src/lib/commercial-packages";
import { isPackageCertificationOfferedInLang, packageStudyHref } from "../src/lib/eipass-standard";
import { packageCertificationName, icdlPackageNote } from "../src/lib/icdl-package";
import { PL300_PACKAGE_NOTE, PL300_SLUG, isPl300Slug, pl300PackageNote } from "../src/lib/pl300-package";

const LANGS = ["it", "en", "fr", "es"] as const;
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("slug is the certification slug used by the backend and the frontend", () => {
  assert.equal(PL300_SLUG, "pl-300-power-bi-data-analyst");
  assert.equal(isPl300Slug(PL300_SLUG), true);
  assert.equal(isPl300Slug("pl-300"), false);
  assert.equal(isPl300Slug(null), false);
});

test("names: 'Dolphin Study · PL-300' in every language, whatever the database name; other certifications unchanged", () => {
  for (const lang of LANGS) {
    const name = packageDisplayName("dolphin-study", packageCertificationName(PL300_SLUG, "Microsoft Power BI Data Analyst", lang), lang);
    assert.equal(name, "Dolphin Study · PL-300", lang);
  }
  assert.equal(packageCertificationName("ccna", "CCNA", "it"), "CCNA");
  assert.equal(packageCertificationName("icdl", "ECDL", "it"), "ECDL (ICDL)");
  assert.equal(packageCertificationName("eipass", "EIPASS", "en"), "EIPASS");
});

test("card content: 336 questions, unlimited explanations, 4 reviews, guide and maps pages per language, no expiry", () => {
  const full = ["explanation", "guide", "map", "progress", "quiz", "review"];
  const byLang = { it: [50, 25], en: [50, 25], fr: [52, 25], es: [50, 25] } as const;
  for (const lang of LANGS) {
    const [g, m] = byLang[lang];
    const f = packageFeatures("dolphin-study", { questionCount: 336, guidePages: g, mapPages: m }, lang, full, true);
    assert.equal(f.length, 5, lang);
    assert.match(f[0], /336/);
    assert.ok(f[3].includes(String(g)) && f[4].includes(String(m)), `${lang}: pages`);
    assert.ok(!f.some((x) => /Mock|simula|exam|lab|scenar/i.test(x)), `${lang}: no Premium/Octopus feature`);
  }
  assert.deepEqual(packageFeatures("dolphin-study", { questionCount: 336, guidePages: 50, mapPages: 25 }, "it", full, true), [
    "Banca domande completa: 336 domande", "Spiegazioni complete senza limiti", "Ripassi per argomento",
    "Guida PDF · 50 pagine", "Mappe concettuali · 25 pagine",
  ]);
  assert.equal(accessValidityLabel(null, "es"), "Acceso sin caducidad al contenido incluido");
  assert.equal(oneTimePaymentLabel("fr"), "paiement unique, sans abonnement");
});

test("a package without guide/map inclusions does not advertise them", () => {
  const f = packageFeatures("dolphin-study", { questionCount: 336, guidePages: 50, mapPages: 25 }, "en", ["explanation", "progress", "quiz", "review"], true);
  assert.deepEqual(f, ["Complete question bank: 336 questions", "Unlimited full explanations", "Topic reviews"]);
});

test("scope note in 4 languages: 4 reviews, guide and maps in the selected language, no affiliation or guarantee claim", () => {
  for (const lang of LANGS) {
    const note = pl300PackageNote(PL300_SLUG, lang);
    assert.equal(note, PL300_PACKAGE_NOTE[lang]);
    assert.match(note!, /\b4\b/);
    assert.match(note!, /PDF/);
    assert.match(note!, /Microsoft/);
    assert.doesNotMatch(note!, /garanti|guarant|simulaz|simulation|simulación|laborator|\blab/i);
  }
  assert.equal(pl300PackageNote("ccna", "it"), undefined);
  assert.equal(icdlPackageNote(PL300_SLUG, "it"), undefined, "ICDL note must not leak onto PL-300");
});

test("promoted in every language, study link to the quiz page", () => {
  for (const lang of LANGS) assert.equal(isPackageCertificationOfferedInLang(PL300_SLUG, lang), true, lang);
  assert.equal(packageStudyHref("/es", PL300_SLUG), `/es/quiz/${PL300_SLUG}`);
});

test("wiring: certification page passes the PL-300 name and note; surfaces share packageCertificationName", () => {
  const page = read("../src/components/CertificationPage.tsx");
  assert.match(page, /pl300PackageNote\(data\.slug, lang\)/);
  assert.match(page, /isPl300Slug\(data\.slug\)/);
  for (const p of [
    "../src/app/(marketing)/pricing/PackagesUpsell.tsx",
    "../src/components/profile/MyPackages.tsx",
    "../src/components/packages/PackageSuccess.tsx",
  ]) assert.match(read(p), /packageCertificationName\(/, p);
});

test("no activation, price or Stripe identifiers are hard-coded in the presentation module", () => {
  const src = read("../src/lib/pl300-package.ts").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(src, /price_[A-Za-z0-9]|prod_[A-Za-z0-9]|sk_(test|live)|1290|12[.,]90/);
  assert.doesNotMatch(src, /Dolphin|Octopus/, "certification-specific module does not duplicate the shared brand");
});

// ---- Free lab CSV download -------------------------------------------------
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { PL300_LAB_CSV_COPY, PL300_LAB_CSV_FILES, PL300_LAB_CSV_ZIP_PATH } from "../src/lib/pl300-package";

test("lab CSV ZIP: static, contains exactly the five approved CSV files and nothing else", () => {
  const zipUrl = new URL(`../public${PL300_LAB_CSV_ZIP_PATH}`, import.meta.url);
  const buf = readFileSync(zipUrl);
  assert.equal(createHash("sha256").update(buf).digest("hex"), "164b6fab49d34a6a827053fcf18c30121df6cab5284255ace425d92317a175c6");
  const listing = execFileSync("python3", ["-I", "-c", "import sys,zipfile;print('\\n'.join(sorted(zipfile.ZipFile(sys.argv[1]).namelist())))", zipUrl.pathname], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(listing, [...PL300_LAB_CSV_FILES].sort());
  assert.ok(!listing.some((n) => /\.pdf$/i.test(n)));
});

test("CSV sample data download: localized in four languages, plain link, no auth, only on the PL-300 page", () => {
  for (const lang of LANGS) {
    const c = PL300_LAB_CSV_COPY[lang];
    assert.ok(c.title && c.body && c.cta, lang);
    assert.ok(/CSV/.test(c.cta), lang);
  }
  const comp = read("../src/components/certification/Pl300LabCsvDownload.tsx");
  assert.match(comp, /href=\{PL300_LAB_CSV_ZIP_PATH\}/);
  assert.ok(!/useAuth|token|fetch\(|"use client"/.test(comp));
  const page = read("../src/components/CertificationPage.tsx");
  assert.match(page, /isPl300Slug\(data\.slug\) && <Pl300LabCsvDownload/);
  assert.ok(!/\/downloads\/.*pdf/i.test(comp + read("../src/lib/pl300-package.ts")));
  assert.match(read("../src/middleware.ts"), /startsWith\("\/downloads\/"\)/);
});
