import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { packageTagline } from "../src/lib/commercial-packages";

const view = readFileSync("src/app/(marketing)/pricing/PremiumComingSoonView.tsx", "utf8");
const upsell = readFileSync("src/app/(marketing)/pricing/PackagesUpsell.tsx", "utf8");

test("il piano annuale si rinnova: la scheda non lo chiama pagamento unico", () => {
  const annual = view.match(/id: "premium_annual".*?perMonth: "([^"]+)"/g) ?? [];
  assert.equal(annual.length, 4);
  for (const row of annual) assert.doesNotMatch(row, /unico|único|unique|one payment/i);
});

test("i prezzi non cambiano", () => {
  for (const price of ['"59,90€"', '"€59.90"', '"9,99€"', '"€9.99"']) assert.ok(view.includes(`price: ${price}`), price);
});

test("nessuna affermazione di popolarita' senza un dato che la sostenga", () => {
  assert.doesNotMatch(view, /Più popolare|Más popular|Most popular|Le plus populaire/);
});

test("Dolphin non include tutto: il richiamo ai pacchetti non promette tutti i contenuti", () => {
  assert.doesNotMatch(upsell, /tutti i contenuti|all the content|tout le contenu|todo el contenido/);
});

test("il pacchetto completo prepara all'esame, non promette di superarlo", () => {
  for (const lang of ["it", "en", "fr", "es"] as const) assert.doesNotMatch(packageTagline("octopus-complete", lang), /superare|pass the|réussir|aprobar/i);
});
