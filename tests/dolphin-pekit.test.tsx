// Dolphin PEKIT: il ripasso errori compare sulla scheda solo perche' l'offerta lo include davvero.
import { test } from "node:test";
import assert from "node:assert/strict";
import { packageFeatures } from "../src/lib/commercial-packages";

const STANDARD = ["explanation", "guide", "map", "progress", "quiz", "review"];
const PEKIT = [...STANDARD, "mistake_review"];
const MISTAKES = { it: "Ripasso degli errori", en: "Mistake review", fr: "Révision des erreurs", es: "Repaso de errores" } as const;

test("la scheda elenca il ripasso errori quando l'offerta lo include, in tutte le lingue", () => {
  for (const lang of ["it", "en", "fr", "es"] as const) {
    const base = packageFeatures("dolphin-study", { questionCount: 446 }, lang, STANDARD, true);
    const pekit = packageFeatures("dolphin-study", { questionCount: 446 }, lang, PEKIT, true);
    assert.deepEqual(pekit, [...base, MISTAKES[lang]], lang);
    assert.ok(!base.includes(MISTAKES[lang]), `${lang}: gli altri Dolphin non cambiano`);
  }
});

test("senza elenco delle inclusioni, o con un prodotto sconosciuto, non promette nulla", () => {
  assert.ok(!packageFeatures("dolphin-study", {}, "it").includes(MISTAKES.it));
  assert.ok(!packageFeatures("dolphin-study", {}, "it", null, true).includes(MISTAKES.it));
  assert.ok(!packageFeatures("altro", {}, "it", PEKIT, true).includes(MISTAKES.it));
  assert.equal(packageFeatures("octopus-complete", {}, "it", PEKIT, true).filter((f) => f === MISTAKES.it).length, 1);
});
