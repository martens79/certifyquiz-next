import test from "node:test";
import assert from "node:assert/strict";
import { COPY, splitRemaining, daysLeft, formatMoney, CHRISTMAS_PATH } from "../src/lib/promo-christmas";

const LANGS = ["it", "en", "fr", "es"] as const;

test("countdown: scomposizione da millisecondi del server", () => {
  assert.deepEqual(splitRemaining(90061000), { days: 1, hours: 1, minutes: 1, seconds: 1 });
  assert.deepEqual(splitRemaining(-5), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("giorni residui: per eccesso, mai negativi, input invalido = 0", () => {
  const now = Date.parse("2026-12-20T10:00:00Z");
  assert.equal(daysLeft("2027-01-19T10:00:00Z", now), 30);
  assert.equal(daysLeft("2027-01-19T10:00:01Z", now), 31);
  assert.equal(daysLeft("2026-12-01T00:00:00Z", now), 0);
  assert.equal(daysLeft(null, now), 0);
  assert.equal(daysLeft("boh", now), 0);
});

test("testi: 4 lingue complete, nessun nome interno, nessun prezzo hardcoded", () => {
  const keys = Object.keys(COPY.it).sort();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(COPY[l]).sort(), keys, l);
    assert.deepEqual(Object.keys(COPY[l].errors).sort(), Object.keys(COPY.it.errors).sort(), l);
    assert.deepEqual(Object.keys(COPY[l].reasons).sort(), Object.keys(COPY.it.reasons).sort(), l);
    const blob = JSON.stringify(COPY[l]) + COPY[l].cardTitle("X") + COPY[l].buy("X") + COPY[l].profileLeft(3) + COPY[l].successText("d");
    assert.ok(!/dolphin|octopus/i.test(blob), `nome interno in ${l}`);
    assert.ok(!/7[,.]90/.test(blob), `prezzo hardcoded in ${l}`);
    assert.ok(COPY[l].heroText.includes("{price}") && COPY[l].bannerTitle.includes("{price}"));
    assert.ok(CHRISTMAS_PATH[l].startsWith("/"));
  }
});

test("prezzo formattato dalla valuta del server", () => {
  assert.match(formatMoney(790, "EUR", "it"), /7,90/);
  assert.match(formatMoney(790, "EUR", "en"), /7\.90/);
});

import { readFileSync, existsSync } from "node:fs";
import { CHRISTMAS_SLUG_BY_LANG, christmasPath } from "../src/lib/paths";
import { christmasMetadata } from "../src/lib/promo-christmas";

test("percorsi: fonte unica in lib/paths, canonici e tutte le pagine esistono", () => {
  assert.deepEqual(CHRISTMAS_PATH, { en: "/christmas", it: "/it/natale", fr: "/fr/noel", es: "/es/navidad" });
  for (const l of LANGS) {
    assert.equal(CHRISTMAS_PATH[l], christmasPath(l));
    assert.ok(existsSync(`src/app${CHRISTMAS_PATH[l]}/page.tsx`), l);
  }
  assert.equal(new Set(Object.values(CHRISTMAS_SLUG_BY_LANG)).size, 4);
});

test("selettore lingua: il ramo Christmas esiste e usa il percorso centrale (nessun workaround nei componenti)", () => {
  const sw = readFileSync("src/components/LocaleSwitcher.tsx", "utf8");
  assert.match(sw, /CHRISTMAS_RE = sectionListRe\(CHRISTMAS_SLUG_BY_LANG\)/);
  assert.match(sw, /CHRISTMAS_RE\.test\(pathname\)[\s\S]{0,80}christmasPath\(next\)/);
  // la regex generata riconosce ciascuna delle 4 landing e rifiuta i percorsi inesistenti (/fr/christmas)
  const re = new RegExp(`^\\/(?:(it)\\/${CHRISTMAS_SLUG_BY_LANG.it}|(fr)\\/${CHRISTMAS_SLUG_BY_LANG.fr}|(es)\\/${CHRISTMAS_SLUG_BY_LANG.es}|${CHRISTMAS_SLUG_BY_LANG.en})\\/?$`, "i");
  for (const l of LANGS) assert.ok(re.test(CHRISTMAS_PATH[l]), l);
  assert.ok(!re.test("/fr/christmas") && !re.test("/it/christmas") && !re.test("/natale"));
  // 12 transizioni: da ogni lingua a ogni altra si arriva a un percorso esistente
  let n = 0;
  for (const from of LANGS) for (const to of LANGS) if (from !== to) { n++; assert.ok(existsSync(`src/app${christmasPath(to)}/page.tsx`)); }
  assert.equal(n, 12);
});

test("metadata landing: noindex, canonical su se stessa, hreflang reciproci e x-default EN", () => {
  for (const l of LANGS) {
    const m = christmasMetadata(l);
    assert.equal(m.robots.index, false);
    assert.ok(m.alternates.canonical.endsWith(CHRISTMAS_PATH[l]), l);
    assert.equal(Object.keys(m.alternates.languages).length, 5);
    assert.ok(m.alternates.languages["x-default"].endsWith("/christmas"));
  }
});

import { parseChristmasStatus, parseOfferPrice, formatOpening } from "../src/lib/promo-christmas";

const okStatus = (o: Record<string, unknown> = {}) => ({ success: true, id: "christmas-2026", state: "upcoming", enabled: true, startsAt: 1797634800000, endsAt: 1798758000000, serverNow: 1797585487837, remainingMs: 49312163, ...o });

test("status: i quattro stati validi sono riconosciuti, upcoming non e' active ne' ended", () => {
  assert.equal(parseChristmasStatus(okStatus())?.state, "upcoming");
  assert.equal(parseChristmasStatus(okStatus({ state: "active", remainingMs: 1000 }))?.state, "active");
  assert.equal(parseChristmasStatus(okStatus({ state: "ended", remainingMs: 0 }))?.state, "ended");
  assert.equal(parseChristmasStatus(okStatus({ state: "disabled", enabled: false }))?.state, "disabled");
  assert.equal(parseChristmasStatus(okStatus())?.remainingMs, 49312163);
});

test("status: risposte invalide => null (ERRORE, mai 'terminata')", () => {
  for (const bad of [null, undefined, "x", 5, {}, okStatus({ id: "altra" }), okStatus({ state: "boh" }), okStatus({ state: undefined }),
    okStatus({ remainingMs: "abc" }), okStatus({ remainingMs: -1 }), okStatus({ remainingMs: null }), okStatus({ startsAt: undefined }), okStatus({ state: "active", endsAt: NaN })]) {
    assert.equal(parseChristmasStatus(bad), null, JSON.stringify(bad));
  }
});

test("offerte: prezzo/valuta/durata dal server; dati mancanti => null (mai 0 EUR)", () => {
  assert.deepEqual(parseOfferPrice({ offers: [{ amountMinor: 790, currency: "EUR", durationDays: 30 }] }), { amountMinor: 790, currency: "EUR", durationDays: 30 });
  for (const bad of [null, {}, { offers: [] }, { offers: [{ amountMinor: 0, currency: "EUR", durationDays: 30 }] }, { offers: [{ amountMinor: 790, durationDays: 30 }] }, { offers: [{ amountMinor: 790, currency: "EUR" }] }, { offers: "x" }]) {
    assert.equal(parseOfferPrice(bad), null, JSON.stringify(bad));
  }
});

test("data di apertura nel fuso Europe/Rome: 19 dicembre 2026 alle 00:00 in tutte le lingue", () => {
  for (const l of LANGS) {
    const s = formatOpening(1797634800000, l);
    assert.match(s, /19/); assert.match(s, /2026/); assert.match(s, /00[:.]00/);
  }
});

test("testi di stato: opensOn/notYet/unavailable presenti e non vuoti nelle 4 lingue", () => {
  for (const l of LANGS) {
    assert.ok(COPY[l].opensOn("X").includes("X"));
    assert.ok(COPY[l].notYet.length > 5 && COPY[l].unavailable.length > 20);
    assert.ok(COPY[l].unavailable !== COPY[l].ended);
  }
});

test("guardia checkout: nessun acquisto senza stato 'active' dal server, landing non conflata errore con terminata", () => {
  const co = readFileSync("src/components/promo/ChristmasCheckout.tsx", "utf8");
  assert.match(co, /const canBuy = !preview && offersState === "active"/);
  assert.match(co, /if \(!offer \|\| !canBuy \|\| pending\.current\) return;/);
  const land = readFileSync("src/components/promo/ChristmasLanding.tsx", "utf8");
  assert.match(land, /phase === "error"[\s\S]{0,200}christmas-unavailable/);
  assert.ok(!/if \(!campaign\)/.test(land));
  const hook = readFileSync("src/lib/promo-client.ts", "utf8");
  assert.match(hook, /state === "active" \? \(j\.campaign as PromoCampaign\)/); // usePromoCampaign invariato: solo active
});

import { christmasSelection, christmasOfferHref } from "../src/lib/promo-christmas";

test("deep link e ritorno login: solo slug presenti nelle offerte, tutte le lingue", () => {
  const offers = [{ certificationSlug: "ccna" }, { certificationSlug: "network-plus" }];
  for (const lang of LANGS) {
    const url = new URL(christmasOfferHref(lang, "network-plus"), "https://isolated.test");
    assert.equal(url.pathname, CHRISTMAS_PATH[lang]);
    assert.equal(christmasSelection(url.search, offers), "network-plus");
    assert.equal(christmasSelection("?cert=inesistente", offers), "");
    assert.equal(christmasSelection("?cert=%2F%2Fexample.test", offers), "");
    assert.equal(christmasSelection("", offers), "");
    assert.equal(christmasSelection("?cert=ccna", []), "");
    assert.equal(christmasOfferHref(lang, null), CHRISTMAS_PATH[lang]);
    assert.ok(COPY[lang].chooseContinue.length > 5);
  }
});

test("checkout: scelta visibile prima dell'offerta e ripristino esplicito, niente checkout anonimo", () => {
  const co = readFileSync("src/components/promo/ChristmasCheckout.tsx", "utf8");
  assert.match(co, /christmasSelection\(window\.location\.search, offers\)/);
  assert.match(co, /!offer && !fixedSlug[\s\S]*?data-testid="christmas-choose-continue"[\s\S]*?selectRef\.current\?\.focus\(\)/);
  const guest = co.slice(co.indexOf("if (!getToken()) {"), co.indexOf("pending.current = true"));
  assert.match(guest, /promo_login_click/);
  assert.match(guest, /window\.location\.assign/);
  assert.match(guest, /return;/);
  assert.ok(!guest.includes('method: "POST"') && !guest.includes("promo_checkout_click"));
  const land = readFileSync("src/components/promo/ChristmasLanding.tsx", "utf8");
  assert.ok(land.indexOf("<ChristmasCheckout") < land.indexOf("t.includes.map"));
  assert.match(land, /promo_landing_view/);
  assert.match(land, /!upcoming && <a href="#christmas-checkout-section"/);
});

test("CTA quiz: soltanto nei gate Free, non in preview, e link alla promo non al checkout", () => {
  const quiz = readFileSync("src/components/quiz/QuizEngine.tsx", "utf8");
  const gate = readFileSync("src/components/promo/ChristmasGateOffer.tsx", "utf8");
  assert.equal((quiz.match(/!previewCheckAnswer && !disableTelemetry && isLoggedIn && showPremiumUpsell && \(/g) || []).length, 2);
  assert.match(quiz, /<ChristmasGateOffer .*source="post_gate_quiz_limit"/);
  assert.match(quiz, /<ChristmasGateOffer .*source="locked_wrong_explanation"/);
  assert.match(gate, /if \(!campaign \|\| campaign\.durationDays !== 30/);
  assert.match(gate, /href=\{christmasOfferHref\(lang, slug\)\}/);
  assert.ok(!gate.includes("POST") && !gate.includes("checkout.stripe"));
});
