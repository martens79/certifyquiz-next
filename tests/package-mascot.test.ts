import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PackageMascot from "../src/components/certification/PackageMascot";

test("four original mascots render as decorative fixed-size SVGs", () => {
  const renders = new Set<string>();
  for (const tier of ["free", "dolphin-study", "octopus-complete", "premium"] as const) {
    const markup = renderToStaticMarkup(React.createElement(PackageMascot, { tier }));
    assert.match(markup, /<svg/);
    assert.ok(markup.includes(`data-package-mascot="${tier}"`));
    assert.match(markup, /aria-hidden="true"/);
    assert.match(markup, /focusable="false"/);
    assert.match(markup, /width="40"/);
    assert.match(markup, /height="40"/);
    assert.match(markup, /<path/);
    assert.doesNotMatch(markup, /<image|<script|tabindex|<a[ >]/i);
    renders.add(markup.replace(/data-package-mascot="[^"]+"/, ""));
  }
  assert.equal(renders.size, 4);
});

test("card wiring selects each mascot by stable tier, never by translated labels", () => {
  const card = readFileSync(new URL("../src/components/certification/CertificationPackageOffers.tsx", import.meta.url), "utf8");
  assert.match(card, /<PackageMascot tier="free" \/>/);
  assert.match(card, /o\.productCode === "dolphin-study" \? <PackageMascot tier="dolphin-study" \/>/);
  assert.match(card, /o\.productCode === "octopus-complete" \? <PackageMascot tier="octopus-complete" \/> : null/);
  assert.match(card, /<PackageMascot tier="premium" \/>/);
  assert.match(card, /<h3[^>]*>\{hasDolphinBadge \? certificationName : packageDisplayName/);
});

test("mascot and heading stack vertically to preserve full title width", () => {
  const card = readFileSync(new URL("../src/components/certification/CertificationPackageOffers.tsx", import.meta.url), "utf8");
  assert.match(card, /flex-col items-start gap-2 text-lg! leading-tight! font-black"><PackageMascot tier="free"/);
  assert.match(card, /flex-col items-start gap-2 text-lg! leading-tight! font-black"><PackageMascot tier="premium"/);
  assert.match(card, /flex-col items-start gap-2">\s*\{o\.productCode === "dolphin-study"/);
  assert.match(card, /text-lg! leading-tight! font-black text-slate-950 break-normal">\{hasDolphinBadge/);
});

test("Sloth Free and Owl Premium are consistent public names in every locale", () => {
  const card = readFileSync(new URL("../src/components/certification/CertificationPackageOffers.tsx", import.meta.url), "utf8");
  assert.match(card, /<PackageMascot tier="free" \/><span className="min-w-0">Sloth Free<\/span>/);
  assert.match(card, /<PackageMascot tier="premium" \/><span className="min-w-0">Owl Premium<\/span>/);
});
