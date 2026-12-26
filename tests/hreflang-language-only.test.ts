import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { enRootDetailPath, localizedDetailPath, toHreflang, toOgLocale } from "../src/lib/paths.ts";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);

test("hreflang: solo la lingua; il paese resta soltanto in og:locale", () => {
  assert.deepEqual((["it", "en", "fr", "es"] as const).map(toHreflang), ["it", "en", "fr", "es"]);
  assert.deepEqual((["it", "en", "fr", "es"] as const).map(toOgLocale), ["it-IT", "en-US", "fr-FR", "es-ES"]);
});

test("hreflang: nessun codice lingua-paese negli elenchi `languages`", () => {
  const found = files("src").filter((f) =>
    /languages\s*[:=][^;]{0,600}?["'](?:it-IT|en-US|fr-FR|es-ES)["']\s*[\]:]/.test(readFileSync(f, "utf8")));
  assert.deepEqual(found, []);
});

test("CCNA: quattro pagine distinte, l'inglese alla radice, URL invariati", () => {
  assert.equal(enRootDetailPath("ccna"), "/certifications/ccna");
  assert.deepEqual((["it", "fr", "es"] as const).map((l) => localizedDetailPath(l, "ccna")),
    ["/it/certificazioni/ccna", "/fr/certifications/ccna", "/es/certificaciones/ccna"]);
});
