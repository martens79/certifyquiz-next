import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EOY_COPY, END_OF_YEAR_PATH, endOfYearMetadata, formatMoney, formatDayAfter, formatSaleEnd, parseSale, scoped } from "../src/lib/promo-end-of-year";
import { END_OF_YEAR_SLUG_BY_LANG, CHRISTMAS_SLUG_BY_LANG } from "../src/lib/paths";
import { checkoutOutcome } from "../src/lib/map-purchase";
import { MAPS_DESCRIPTION, MAPS_SUBTITLE, mapsOnSale, pickMapsCopy } from "../src/lib/map-overview-copy";
import SalePriceTag from "../src/components/promo/SalePriceTag";
import { MapCard, type MapCardItem } from "../src/components/maps/MapOverviewGrid";

const LANGS = ["it", "en", "fr", "es"] as const;
const START = Date.parse("2026-12-26T00:00:00+01:00"), END = Date.parse("2027-01-01T00:00:00+01:00");
const offer = (o: Record<string, unknown> = {}) => ({ type: "guide", slug: "ccna", title: "Guida CCNA", certificationSlug: "ccna", certificationName: "CCNA", kind: "discount", listAmountMinor: 499, amountMinor: 249, currency: "EUR", ...o });
const body = (o: Record<string, unknown> = {}) => ({ success: true, id: "end-of-year-2026", state: "active", startsAt: START, endsAt: END, remainingMs: 1000, percentOff: 50, mapsIncluded: false, offers: [offer()], ...o });
const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\u00a0/g, " ");

test("denominazioni ufficiali e testi completi nelle quattro lingue", () => {
  assert.deepEqual(LANGS.map((l) => EOY_COPY[l].name), ["Speciale Fine Anno", "End of Year Sale", "Offre de fin d'année", "Oferta de fin de año"]);
  const keys = Object.keys(EOY_COPY.it).sort();
  for (const l of LANGS) {
    const c = EOY_COPY[l];
    assert.deepEqual(Object.keys(c).sort(), keys, l);
    assert.equal(c.terms.length, EOY_COPY.it.terms.length, l);
    const blob = JSON.stringify(c) + c.until("X") + c.startsOn("X");
    assert.ok(!/\d+[.,]\d{2}|\b50\b/.test(blob), `importo o percentuale scritti a mano in ${l}`);
    for (const v of Object.values(c)) if (typeof v === "string") assert.ok(v.trim().length > 0, l);
    assert.ok(c.until("X").includes("X") && c.startsOn("X").includes("X"));
    // senza vendita delle mappe il titolo non le promette
    assert.ok(!/map|carte/i.test(scoped(c.headline, false, 50) + scoped(c.intro, false, 50)), l);
    assert.match(scoped(c.headline, true, 50), /map|carte/i);
    assert.match(scoped(c.headline, true, 50), /50/);
  }
  assert.equal(new Set(LANGS.map((l) => JSON.stringify(EOY_COPY[l].terms))).size, 4, "nessuna lingua lasciata non tradotta");
});

test("risposta del server: stati validi, dati incoerenti = null (mai 'terminata')", () => {
  assert.equal(parseSale(body())?.offers[0].amountMinor, 249);
  assert.equal(parseSale(body({ state: "upcoming", offers: [offer()] }))?.offers.length, 0, "prima dell'inizio nessun prezzo scontato");
  assert.equal(parseSale(body({ state: "ended", remainingMs: 0 }))?.offers.length, 0);
  assert.equal(parseSale({ id: "end-of-year-2026", state: "disabled" })?.state, "disabled");
  for (const bad of [null, "x", {}, body({ id: "christmas-2026" }), body({ state: "boh" }), body({ remainingMs: "5" }), body({ remainingMs: -1 }), body({ endsAt: null }), body({ percentOff: 0 }), body({ percentOff: 100 }), body({ percentOff: undefined })])
    assert.equal(parseSale(bad), null, JSON.stringify(bad));
});

test("offerte con importi non validi scartate: si torna al listino", () => {
  for (const o of [{ amountMinor: 0 }, { amountMinor: 2.49 }, { amountMinor: "249" }, { amountMinor: 499 }, { amountMinor: 600 }, { listAmountMinor: null }, { currency: "" }, { currency: "euro" }, { slug: "" }, { type: "package" }, { kind: undefined }, { kind: "launch" }, { kind: "launch", laterAmountMinor: 249 }])
    assert.equal(parseSale(body({ offers: [offer(o)] }))?.offers.length, 0, JSON.stringify(o));
});

test("valuta: euro nel formato di ogni lingua", () => {
  assert.deepEqual(LANGS.map((l) => formatMoney(249, "EUR", l).replace(/[\u00a0\u202f]/g, " ")), ["2,49 €", "€2.49", "2,49 €", "2,49 €"]);
  assert.deepEqual(LANGS.map((l) => formatMoney(149, "EUR", l).replace(/[\u00a0\u202f]/g, " ")), ["1,49 €", "€1.49", "1,49 €", "1,49 €"]);
});

test("scadenza mostrata: 31 dicembre 23:59 ora di Roma, in ogni lingua", () => {
  for (const l of LANGS) assert.match(formatSaleEnd(END, l), /31.*23[:.]59/, l);
});

test("prezzo di listino barrato e prezzo scontato, distinguibili anche da un lettore di schermo", () => {
  const sale = { kind: "discount" as const, listAmountMinor: 499, amountMinor: 249, currency: "EUR", percentOff: 50 };
  for (const l of LANGS) {
    const html = renderToStaticMarkup(createElement(SalePriceTag, { lang: l, sale }));
    assert.match(html, /<s [^>]*>[^<]*4[.,]99[^<]*<\/s>/);
    assert.match(html, /<strong[^>]*>[^<]*2[.,]49[^<]*<\/strong>/);
    assert.match(plain(html), new RegExp(`${EOY_COPY[l].was}: .*4[.,]99.*${EOY_COPY[l].now}: .*2[.,]49.*−50%`));
  }
});

test("mappe: 'Prezzo speciale di lancio' nelle 4 lingue, mai un barrato, una percentuale o un prezzo precedente", () => {
  assert.deepEqual(LANGS.map((l) => EOY_COPY[l].launch), ["Prezzo speciale di lancio", "Special launch price", "Prix spécial de lancement", "Precio especial de lanzamiento"]);
  for (const l of LANGS) for (const compact of [true, false]) {
    const html = renderToStaticMarkup(createElement(SalePriceTag, { lang: l, compact, sale: { kind: "launch", laterAmountMinor: 299, amountMinor: 149, currency: "EUR" } }));
    assert.match(plain(html), /1[.,]49/);
    assert.ok(plain(html).includes(EOY_COPY[l].launch));
    assert.ok(!/<s[ >]|%|2[.,]99/.test(html) && !plain(html).includes(EOY_COPY[l].was), html);
  }
  // il prezzo successivo e' sempre legato alla data da cui vale
  assert.deepEqual(LANGS.map((l) => EOY_COPY[l].later(formatDayAfter(END, l), "X")), ["Dal 1° gennaio: X", "From January 1: X", "À partir du 1er janvier : X", "Desde el 1 de enero: X"]);
});

test("scheda mappa: prezzo di lancio con offerta, identica a prima senza; nessun prezzo se la vendita e' spenta o c'e' gia' accesso", () => {
  const item: MapCardItem = { id: 1, slug: "ccna-maps", title: "Mappe", description: null, lang_available: true, price: 2.99, page_count: 8, map_count: 7, certification_slug: "ccna", certification_name: "CCNA", access: "locked", purchase_available: true, imageUrl: null };
  const sale = { kind: "launch" as const, laterAmountMinor: 299, amountMinor: 149, currency: "EUR" };
  const render = (patch: Partial<MapCardItem>, s: typeof sale | null | undefined) => plain(renderToStaticMarkup(createElement(MapCard, { lang: "it", item: { ...item, ...patch }, access: patch.access ?? "locked", userStatus: "free" as never, purchase: { signedIn: true, onAccessChanged: () => {} }, ...(s === undefined ? {} : { sale: s }) })));
  assert.match(render({}, sale), /Acquista queste mappe \(1,49 €\)/);
  assert.ok(!/<s[ >]|2,99/.test(render({}, sale)), 'senza data di fine il prezzo successivo non compare');
  assert.equal(render({}, null), render({}, undefined));
  assert.match(render({}, null), /Acquista queste mappe \(2,99 €\)/);
  for (const patch of [{ purchase_available: false }, { access: "premium" as const }, { access: "package" as const }, { access: "purchased" as const }]) assert.ok(!/1,49/.test(render(patch, sale)), JSON.stringify(patch));
});

test("prezzo cambiato durante l'acquisto: esito dedicato, mai un reindirizzamento", () => {
  assert.deepEqual(checkoutOutcome(409, { error: "price_changed", amountMinor: 299 }), { type: "price_changed" });
});

test("landing: percorsi, pagine, metadata noindex, hreflang reciproci e selettore lingua", () => {
  assert.deepEqual(END_OF_YEAR_PATH, { en: "/end-of-year-sale", it: "/it/speciale-fine-anno", fr: "/fr/offre-fin-annee", es: "/es/oferta-fin-de-ano" });
  for (const l of LANGS) {
    const page = readFileSync(`src/app${END_OF_YEAR_PATH[l]}/page.tsx`, "utf8");
    assert.ok(page.includes(`<EndOfYearLanding lang="${l}" />`) && page.includes("notFound()"));
    const m = endOfYearMetadata(l);
    assert.equal(m.robots.index, false);
    assert.ok(m.title.startsWith(EOY_COPY[l].name) && m.alternates.canonical.endsWith(END_OF_YEAR_PATH[l]));
    assert.equal(Object.keys(m.alternates.languages).length, 5);
    assert.ok(existsSync(`src/app${END_OF_YEAR_PATH[l]}/page.tsx`));
  }
  assert.equal(new Set([...Object.values(END_OF_YEAR_SLUG_BY_LANG), ...Object.values(CHRISTMAS_SLUG_BY_LANG)]).size, 8);
  assert.match(readFileSync("src/components/LocaleSwitcher.tsx", "utf8"), /END_OF_YEAR_RE\.test\(pathname\)[\s\S]{0,60}endOfYearPath\(next\)/);
});

test("il frontend non calcola lo sconto: nessuna aritmetica sui prezzi nei file della promozione", () => {
  for (const f of ["src/lib/promo-end-of-year.ts", "src/lib/promo-end-of-year-client.ts", "src/components/promo/SalePriceTag.tsx", "src/components/promo/EndOfYearBanner.tsx", "src/components/promo/EndOfYearLanding.tsx"]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/(price|amount|Minor)\w*\s*[*\/]\s*(0?\.5|2|100|\()/i.test(src), f);
    assert.ok(!/2026-12-(26|31)|2027-01-01/.test(src), `data scritta a mano in ${f}`);
  }
});

test("pagina Mappe: l'acquisto singolo si nomina solo a vendita aperta, in quattro lingue e senza importi", () => {
  const SINGLE = { it: /acquistabile singolarmente/, en: /single purchase/, fr: /à l'unité/, es: /por separado/ };
  for (const l of LANGS) for (const t of [MAPS_SUBTITLE[l], MAPS_DESCRIPTION[l]]) {
    assert.match(pickMapsCopy(t, true), SINGLE[l]);
    assert.doesNotMatch(pickMapsCopy(t, false), SINGLE[l]);
    for (const x of [t.single, t.premiumOnly]) { assert.match(x, /Premium/); assert.doesNotMatch(x, /[%€]|\d/); }
  }
  assert.deepEqual([mapsOnSale([]), mapsOnSale([{}]), mapsOnSale([{ purchase_available: false }]), mapsOnSale([{ purchase_available: false }, { purchase_available: true }])], [false, false, false, true]);
});
