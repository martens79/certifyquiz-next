import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import LegalPage from "../src/app/[lang]/[page]/page";
import TermsPage from "../src/app/[lang]/terms/page";

import WithdrawalConsentCheckbox from "../src/components/legal/WithdrawalConsentCheckbox";
import { MapCard, PurchaseConsentPanel, type MapCardItem } from "../src/components/maps/MapOverviewGrid";
import { digitalContentTerms } from "../src/lib/legal/digital-content-terms";
import { legalPath } from "../src/lib/routes";
import {
  WITHDRAWAL_CONSENT_TEXTS,
  WITHDRAWAL_CONSENT_UI,
  WITHDRAWAL_CONSENT_VERSION,
  withdrawalConsentPayload,
  withdrawalTermsHref,
} from "../src/lib/withdrawal-consent";

const LANGS = ["it", "en", "fr", "es"] as const;
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');

// Impronte condivise con il backend (test/digitalConsent.unit.test.js): un testo cambiato in un solo repository,
// o senza una nuova versione, fa fallire i test.
const HASHES = {
  it: "06c31aa722fdad4544cbe1bc1dac3df005f4a5db6314f2582cbe59649151b8c4",
  en: "2998b83db8664822a2b24b3d35ae688df837f3413eecce049de73844f67cd0d8",
  fr: "96f47c262cc822eb2364d6e5971627656c2bd9decb89d244eeebcdec51d7c46e",
  es: "26150c0fe8b8ec912309b157f3b1cd9e0aada0fb8a3b13d189a5a73c685def68",
};

test("the texts shown are exactly the ones the backend accepts and stores", () => {
  assert.equal(WITHDRAWAL_CONSENT_VERSION, "pdf-2026-11-30");
  for (const lang of LANGS) {
    assert.equal(createHash("sha256").update(WITHDRAWAL_CONSENT_TEXTS[lang], "utf8").digest("hex"), HASHES[lang], lang);
    assert.deepEqual(withdrawalConsentPayload(lang), {
      accepted: true, version: "pdf-2026-11-30", lang, text: WITHDRAWAL_CONSENT_TEXTS[lang],
    });
  }
});

test("the checkbox is mandatory, never pre-selected, and the terms link is outside its label", () => {
  for (const lang of LANGS) {
    const html = decode(renderToStaticMarkup(createElement(WithdrawalConsentCheckbox, { lang, id: "c", checked: false, onChange: () => {} })));
    assert.match(html, /<input[^>]*type="checkbox"[^>]*required=""/);
    assert.doesNotMatch(html, /<input[^>]*checked=""/);
    assert.ok(html.includes(WITHDRAWAL_CONSENT_TEXTS[lang]), lang);
    const label = html.slice(html.indexOf("<label"), html.indexOf("</label>"));
    assert.ok(!label.includes("<a "), "il link non deve spuntare la casella");
    assert.ok(html.includes(`href="${withdrawalTermsHref(lang)}"`));
    assert.ok(!html.includes('role="alert"'));
    const invalid = decode(renderToStaticMarkup(createElement(WithdrawalConsentCheckbox, { lang, id: "c", checked: false, invalid: true, onChange: () => {} })));
    assert.ok(invalid.includes('role="alert"') && invalid.includes(WITHDRAWAL_CONSENT_UI[lang].required));
    assert.ok(invalid.includes('aria-invalid="true"'));
  }
});

test("map purchase: the card asks for the declaration only in the second step", () => {
  const item: MapCardItem = {
    id: 1, slug: "ccna-maps", title: "CCNA", description: null, lang_available: true, price: 2.99, page_count: 11, map_count: 10,
    certification_slug: "ccna", certification_name: "CCNA", access: "locked", purchase_available: true, imageUrl: null,
  };
  const card = renderToStaticMarkup(createElement(MapCard, {
    lang: "it", item, access: "locked", userStatus: "free" as never, purchase: { signedIn: true, onAccessChanged: () => {} },
  }));
  assert.match(card, /Acquista queste mappe/);
  assert.doesNotMatch(card, /type="checkbox"/);
  for (const lang of LANGS) {
    const panel = decode(renderToStaticMarkup(createElement(PurchaseConsentPanel, {
      lang, id: "p", price: "2,99 €", checked: false, invalid: false, buying: false,
      onChange: () => {}, onProceed: () => {}, onCancel: () => {},
    })));
    assert.ok(panel.includes(WITHDRAWAL_CONSENT_TEXTS[lang]));
    assert.ok(panel.includes(`${WITHDRAWAL_CONSENT_UI[lang].proceed} (2,99 €)`));
    assert.ok(panel.includes('data-twa-hide="1"'));
    assert.doesNotMatch(panel, /checked=""/);
  }
});

test("both checkouts send the declaration and refuse to start without it", () => {
  for (const [file, guard] of [
    ["src/components/guides/GuideAccessGate.tsx", /async function handleBuy\(\) \{\s*setError\(null\);\s*if \(!consent\)/],
    ["src/components/maps/MapOverviewGrid.tsx", /async function handleProceed\(\) \{[^}]*?if \(!consent\)/],
  ] as const) {
    const source = readFileSync(file, "utf8");
    assert.match(source, guard, file);
    assert.match(source, /withdrawal_consent: withdrawalConsentPayload\(lang\)/, file);
    assert.match(source, /useState\(false\);/, file);
  }
});

test("subscriptions and packages do not use the PDF declaration", () => {
  for (const file of ["src/app/(marketing)/pricing/PremiumComingSoonView.tsx", "src/components/certification/CertificationPackageOffers.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /withdrawal-consent|WithdrawalConsent|withdrawal_consent/, file);
  }
});

test("terms: four languages, scope limited to PDF purchases, guarantee kept, no invented seller data", () => {
  const exclusion = { it: "Non si applica agli abbonamenti Premium", en: "does not apply to Premium subscriptions", fr: "ne s'applique ni aux abonnements Premium", es: "No se aplica a las suscripciones Premium" };
  for (const lang of LANGS) {
    const terms = digitalContentTerms(lang);
    assert.ok(terms.scope.includes(exclusion[lang]), lang);
    assert.match(terms.withdrawal.join(" "), /14/);
    assert.match(terms.guarantee, /2019\/770/);
    assert.ok(terms.form.includes("certifyquiz@gmail.com"));
    assert.doesNotMatch(terms.sellerLine, /Indirizzo|Address|Adresse|Dirección|undefined/);
    const full = digitalContentTerms(lang, { address: "Via Prova 1", vatId: "IT000" });
    assert.ok(full.sellerLine.includes("Via Prova 1") && full.sellerLine.includes("IT000"));
  }
});

// Tutte le pagine termini raggiungibili dal sito: TSX (inglese e indirizzi /terms) e Markdown (footer IT, FR, ES).
const TERMS_PAGES = {
  "/it/termini": () => LegalPage({ params: Promise.resolve({ lang: "it" as const, page: "termini" }) }),
  "/fr/conditions": () => LegalPage({ params: Promise.resolve({ lang: "fr" as const, page: "conditions" }) }),
  "/es/terminos": () => LegalPage({ params: Promise.resolve({ lang: "es" as const, page: "terminos" }) }),
  "/terms": () => TermsPage({ params: Promise.resolve({ lang: "en" as const }) }),
  "/fr/terms": () => TermsPage({ params: Promise.resolve({ lang: "fr" as const }) }),
  "/es/terms": () => TermsPage({ params: Promise.resolve({ lang: "es" as const }) }),
};

test("every reachable terms page carries the digital content section, once", async () => {
  for (const [path, render] of Object.entries(TERMS_PAGES)) {
    const html = renderToStaticMarkup(await render());
    assert.equal(html.split('id="digital-content"').length - 1, 1, path);
    assert.ok(html.includes("2019/770"), path);
  }
});

test("the terms links of the footer and of the purchase step lead to a page with that section", () => {
  for (const lang of LANGS) {
    assert.ok(legalPath(lang, "terms") in TERMS_PAGES, legalPath(lang, "terms"));
    const [path, anchor] = withdrawalTermsHref(lang).split("#");
    assert.ok(path in TERMS_PAGES && anchor === "digital-content", withdrawalTermsHref(lang));
  }
});

test("other legal pages do not show the consumer sections", async () => {
  const html = renderToStaticMarkup(await LegalPage({ params: Promise.resolve({ lang: "it" as const, page: "privacy" }) }));
  assert.doesNotMatch(html, /id="digital-content"/);
});
