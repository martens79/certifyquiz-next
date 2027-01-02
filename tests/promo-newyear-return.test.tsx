import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { NY_RETURN_COPY, NEWYEAR_RETURN_PATH, viewFromStatus } from "../src/lib/promo-newyear-return";
import { newYearCells } from "../src/lib/admin-newyear";

const LANGS = ["it", "en", "fr", "es"] as const;
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("testi di ritorno: 4 lingue, stesse chiavi, nessun importo o data hardcoded", () => {
  const keys = Object.keys(NY_RETURN_COPY.it).sort();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(NY_RETURN_COPY[l]).sort(), keys, l);
    const blob = JSON.stringify(NY_RETURN_COPY[l]);
    assert.ok(!/\d[,.]\d{2}\s?€|€\s?\d|2027/.test(blob), `cifra/data hardcoded in ${l}`);
    assert.ok(!/dolphin|octopus/i.test(blob));
    for (const v of Object.values(NY_RETURN_COPY[l])) assert.ok(String(v).length > 2);
  }
});
test("percorsi di ritorno: 8 pagine esistenti, tutte diverse", () => {
  const all = [...Object.values(NEWYEAR_RETURN_PATH.confirmed), ...Object.values(NEWYEAR_RETURN_PATH.cancelled)];
  assert.equal(new Set(all).size, 8);
  for (const p of all) assert.ok(existsSync(new URL(`../src/app${p}/page.tsx`, import.meta.url)), p);
});
test("la conferma mostra 'attivo' SOLO se il ledger dice pagato + concesso + data di fine", () => {
  const ok = { enrolled: true, paymentState: "paid", entitlementState: "granted", accessEndsAt: 1 };
  assert.equal(viewFromStatus(ok), "confirmed");
  for (const ps of ["partially_refunded", "disputed", "dispute_won"]) assert.equal(viewFromStatus({ ...ok, paymentState: ps }), "confirmed");
  for (const bad of [null, { enrolled: false }, { ...ok, paymentState: "pending" }, { ...ok, paymentState: "failed" }, { ...ok, paymentState: "expired" }, { ...ok, entitlementState: "none" }, { ...ok, accessEndsAt: 0 }, { ...ok, accessEndsAt: undefined }])
    assert.equal(viewFromStatus(bad as any), "checking", JSON.stringify(bad));
  assert.equal(viewFromStatus({ ...ok, paymentState: "refunded", entitlementState: "revoked" }), "refunded");
  assert.equal(viewFromStatus({ ...ok, paymentState: "dispute_lost", entitlementState: "revoked" }), "refunded");
});
test("pagine di ritorno: nessun gate sul kill switch (chi ha pagato vede sempre lo stato); session_id mai usato per concedere", () => {
  for (const d of ["happy-new-year/confirmed", "it/buon-anno/confermato", "fr/bonne-annee/confirme", "es/feliz-ano-nuevo/confirmado", "happy-new-year/cancelled", "it/buon-anno/annullato", "fr/bonne-annee/annule", "es/feliz-ano-nuevo/cancelado"]) {
    const src = read(`src/app/${d}/page.tsx`);
    assert.ok(!/notFound|newYearPageVisible/.test(src.replace(/\/\/.*$/gm, "")), d);
    assert.match(src, /robots: \{ index: false/);
  }
  const ret = read("src/components/promo/NewYearReturn.tsx").replace(/\/\*.*?\*\//gs, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/session_id|searchParams|URLSearchParams|\blocation\b|window\./.test(ret), "la conferma non deve leggere l'URL per decidere l'accesso");
  assert.match(ret, /billing\/newyear\/status/);
  const canc = read("src/components/promo/NewYearCancelled.tsx");
  assert.ok(!/apiFetch|fetch\(/.test(canc), "l'annullamento non scrive sul server");
});
test("pannello admin: celle dagli aggregati del ledger, endpoint admin dedicato, tab separato", () => {
  const cells = newYearCells({ enrollments: 5, paid: 3, promotionalRevenueMinor: 1470, refundedMinor: 490, potentialMrrMinor: 1470, effectiveMrrMinor: 0, christmasToNewYear: 1, renewed: 0, cancelled: 1, asOfSec: 1 });
  assert.equal(cells.length, 9);
  assert.deepEqual(cells.map((c) => c[0]).slice(0, 2), ["Adesioni", "Pagate"]);
  assert.match(String(cells[2][1]), /14,70/);
  assert.match(read("src/app/admin/subscriptions/NewYearPanel.tsx"), /billing\/newyear\/admin\/analytics/);
  assert.match(read("src/app/admin/subscriptions/AdminSubscriptionsClient.tsx"), /\["newyear", "Happy New Year"\]/);
});
