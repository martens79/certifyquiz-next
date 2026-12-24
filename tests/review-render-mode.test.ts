import assert from "node:assert/strict";
import test from "node:test";
import {
  hasReviewContent,
  hasUsableReviewStructure,
  resolveReviewRenderMode,
} from "../src/lib/review-render-mode.ts";
import type { ReviewModuleStructure } from "../src/lib/review-module-types.ts";

const STRUCTURE: ReviewModuleStructure = {
  version: 1,
  sections: [
    { id: "intro", type: "intro", title: "Introduzione", body: "Testo della lezione." },
    { id: "summary", type: "summary", title: "Riepilogo", keyPoints: ["punto"] },
  ],
};

test("traditional content-only review keeps the legacy markdown renderer", () => {
  assert.equal(resolveReviewRenderMode({ content: "# Titolo\n\nTesto", structure: null, locked: false }), "legacy");
  assert.equal(resolveReviewRenderMode({ content: "# Titolo", locked: false }), "legacy");
});

test("structure-only review renders the module shell when unlocked", () => {
  assert.equal(resolveReviewRenderMode({ content: null, structure: STRUCTURE, locked: false }), "modules");
  assert.equal(resolveReviewRenderMode({ content: "", structure: STRUCTURE, locked: false }), "modules");
  // La struttura ha precedenza sul content quando entrambi esistono e la review è sbloccata.
  assert.equal(resolveReviewRenderMode({ content: "legacy body", structure: STRUCTURE, locked: false }), "modules");
});

test("missing or unusable content and structure fall back to coming soon", () => {
  assert.equal(resolveReviewRenderMode(null), "coming-soon");
  assert.equal(resolveReviewRenderMode({ content: null, structure: null, locked: false }), "coming-soon");
  assert.equal(resolveReviewRenderMode({ content: "", structure: null, locked: false }), "coming-soon");
  assert.equal(resolveReviewRenderMode({ content: "   \n\t", structure: null, locked: false }), "coming-soon");
  assert.equal(resolveReviewRenderMode({ content: null, structure: undefined, locked: false }), "coming-soon");
});

test("a structure with zero sections is not usable and does not replace content", () => {
  const emptyStructure: ReviewModuleStructure = { version: 1, sections: [] };
  assert.equal(hasUsableReviewStructure(emptyStructure), false);
  assert.equal(resolveReviewRenderMode({ content: null, structure: emptyStructure, locked: false }), "coming-soon");
  // Con un content valido la structure vuota viene ignorata: si resta sul legacy.
  assert.equal(resolveReviewRenderMode({ content: "legacy body", structure: emptyStructure, locked: false }), "legacy");
});

test("locked structure-only review stays behind the premium gate (no module bypass)", () => {
  // Cruciale: anche con una structure completa, una review locked non deve
  // mai raggiungere ReviewModuleShell. Il backend manda solo l'outline.
  assert.equal(resolveReviewRenderMode({ content: null, structure: STRUCTURE, locked: true }), "premium");
  assert.equal(resolveReviewRenderMode({ content: "", structure: STRUCTURE, locked: true }), "premium");
});

test("locked traditional and mixed reviews use the premium gate", () => {
  assert.equal(resolveReviewRenderMode({ content: "preview text", structure: null, locked: true }), "premium");
  assert.equal(resolveReviewRenderMode({ content: "preview text", structure: STRUCTURE, locked: true }), "premium");
});

test("helpers reject malformed structures and blank content", () => {
  assert.equal(hasReviewContent("testo"), true);
  assert.equal(hasReviewContent("  "), false);
  assert.equal(hasReviewContent(null), false);
  assert.equal(hasUsableReviewStructure(null), false);
  assert.equal(hasUsableReviewStructure({ version: 1, sections: null as unknown as never }), false);
});
