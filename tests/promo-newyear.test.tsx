import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NY_COPY, NEWYEAR_PATH, formatMoney, formatDate, offerIsPurchasable, isCheckoutUrl, type NewYearOffer } from "../src/lib/promo-newyear";

const LANGS = ["it", "en", "fr", "es"] as const;
const offer = (o: Partial<NewYearOffer> = {}): NewYearOffer => ({ campaign: "new-year-2027", state: "active", enabled: true, available: true, startsAt: 0, endsAt: 2, serverNow: 1, amountMinor: 490, ordinaryAmountMinor: 490, currency: "EUR", months: 2,
  terms: { headline: "h", renewal: "r", cancel: "c", short: "s", text: "t" }, ...o });

test("testi: 4 lingue con le stesse chiavi, nessun nome interno, nessun prezzo hardcoded", () => {
  const keys = Object.keys(NY_COPY.it).sort();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(NY_COPY[l]).sort(), keys, l);
    assert.deepEqual(Object.keys(NY_COPY[l].reasons).sort(), Object.keys(NY_COPY.it.reasons).sort(), l);
    assert.deepEqual(Object.keys(NY_COPY[l].errors).sort(), Object.keys(NY_COPY.it.errors).sort(), l);
    const blob = JSON.stringify(NY_COPY[l]);
    assert.ok(!/dolphin|octopus/i.test(blob), `nome interno in ${l}`);
    assert.ok(!/\d[,.]\d{2}\s?€|€\s?\d/.test(blob), `prezzo hardcoded in ${l}`);
    assert.ok(NY_COPY[l].heroText.includes("{price}") && NY_COPY[l].bannerText.includes("{price}"));
    assert.equal(NY_COPY[l].includes.length, 4);
    assert.ok(NEWYEAR_PATH[l].startsWith("/"));
  }
});
test("percorsi: uno per lingua, tutti diversi", () => { assert.equal(new Set(Object.values(NEWYEAR_PATH)).size, 4); });
test("prezzo e date formattati da valori del server (fuso Europe/Rome)", () => {
  assert.match(formatMoney(490, "EUR", "it"), /4,90/); assert.match(formatMoney(590, "EUR", "en"), /5\.90/);
  assert.match(formatDate(Date.parse("2027-01-31T22:30:00Z"), "it"), /31 gennaio 2027/); assert.match(formatDate(Date.parse("2027-01-31T23:30:00Z"), "it"), /1 febbraio 2027/);
});
test("acquistabile SOLO se server: available + active + prezzo + condizioni di rinnovo", () => {
  assert.equal(offerIsPurchasable(offer()), true);
  for (const bad of [null, undefined, offer({ available: false }), offer({ state: "upcoming" }), offer({ state: "ended" }), offer({ state: "disabled" }), offer({ amountMinor: undefined }), offer({ terms: undefined }), offer({ terms: { headline: "h", renewal: "", cancel: "c", short: "s", text: "t" } }), offer({ terms: { headline: "h", renewal: "r", cancel: "", short: "s", text: "t" } })]) assert.equal(offerIsPurchasable(bad as any), false);
});
test("URL di checkout: solo https://checkout.stripe.com", () => {
  assert.equal(isCheckoutUrl("https://checkout.stripe.com/c/pay/cs_test_1"), true);
  for (const u of ["http://checkout.stripe.com/x", "https://evil.example/checkout.stripe.com", "https://checkout.stripe.com.evil.io/x", "javascript:alert(1)", "", "nope"]) assert.equal(isCheckoutUrl(u), false, u);
});
test("componenti: il client invia solo la lingua, nessun importo/prezzo/utente, nessuna data o cifra hardcoded", () => {
  const src = readFileSync(new URL("../src/components/promo/NewYearOffer.tsx", import.meta.url), "utf8");
  assert.match(src, /body: JSON\.stringify\(\{ lang \}\)/);
  assert.ok(!/priceId|price_|amountMinor:\s*\d|\b490\b|\b4[,.]90\b/.test(src));
  const prof = readFileSync(new URL("../src/components/promo/NewYearProfileStatus.tsx", import.meta.url), "utf8");
  assert.match(prof, /confirm: true/); assert.match(prof, /billing\\\.stripe\\\.com/);
});
test("componenti: banner e landing non mostrano nulla senza conferma del server; pagina 404 con kill switch spento", () => {
  const banner = readFileSync(new URL("../src/components/promo/NewYearBanner.tsx", import.meta.url), "utf8");
  assert.match(banner, /if \(!purchasable/);
  for (const p of ["happy-new-year", "it/buon-anno", "fr/bonne-annee", "es/feliz-ano-nuevo"]) {
    const page = readFileSync(new URL(`../src/app/${p}/page.tsx`, import.meta.url), "utf8");
    assert.match(page, /newYearPageVisible/); assert.match(page, /notFound\(\)/); assert.match(page, /nyMetadata/);
  }
  const meta = readFileSync(new URL("../src/lib/promo-newyear.ts", import.meta.url), "utf8");
  assert.match(meta, /robots: \{ index: false, follow: false \}/);
});
test("isolamento: nessun componente New Year usa Christmas/Dolphin/Study Pass o il popup FreeLimitedTimePopup", () => {
  for (const f of ["NewYearOffer", "NewYearBanner", "NewYearLanding", "NewYearProfileStatus"]) {
    const src = readFileSync(new URL(`../src/components/promo/${f}.tsx`, import.meta.url), "utf8");
    assert.ok(!/FreeLimitedTimePopup|\/promo\/christmas|study-pass|certification_package/.test(src), f);
  }
});
test("V6: limite esplicito, in quattro lingue, visibile nella sezione condizioni prima del checkout", () => {
  const limits = { it: /una sola volta per account/, en: /only once per account/, fr: /une seule fois par compte/, es: /una sola vez por cuenta/ };
  for (const l of LANGS) assert.match(NY_COPY[l].purchaseLimit, limits[l]);
  const src = readFileSync(new URL("../src/components/promo/NewYearOffer.tsx", import.meta.url), "utf8");
  const limit = src.indexOf('data-testid="newyear-purchase-limit"');
  assert.ok(limit > 0 && limit < src.indexOf('<button type="button"'));
  assert.match(src, /offer\.terms\.purchaseLimit \|\| t\.purchaseLimit/);
});
