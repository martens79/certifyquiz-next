import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CONTENT } from "../src/components/roadmaps/NetworkingRoadmapPage";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("roadmap Networking: nessun anno nei titoli, in pagina e per i motori di ricerca", () => {
  for (const lang of ["it", "en", "fr", "es"] as const) assert.doesNotMatch(CONTENT[lang].title, /20\d\d/, lang);
  for (const file of ["src/app/roadmap-networking/page.tsx", "src/app/[lang]/roadmap-networking/page.tsx"]) {
    const titles = read(file).match(/^\s*title: ".*"/gm) ?? [];
    assert.ok(titles.length > 0);
    for (const title of titles) assert.doesNotMatch(title, /20\d\d/);
  }
});

test("roadmap Networking: lingua e assistente non coprono la mappa sul telefono", () => {
  assert.match(read("src/components/ChatbotWidget.tsx"), /hideOnPhoneMap = pathname\.endsWith\("\/roadmap-networking"\)/);
  assert.match(read("src/components/i18n/LanguageSuggestionBanner.tsx"), /pathname\.endsWith\("\/roadmap-networking"\)/);
});
