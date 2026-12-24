import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { assertServedBlueprint, CCNA_V2_SELECTOR_ENABLED, CCNA_VERSION_COPY, ccnaV2LoadError, isCcnaSelectorActive, mockStorageScope, parseCcnaBlueprint } from "../src/lib/ccna-blueprint-version";

const LANGS = ["it", "en", "fr", "es"] as const;

test("spento senza configurazione, e comunque solo per la CCNA", () => {
  assert.equal(CCNA_V2_SELECTOR_ENABLED, false);
  assert.equal(isCcnaSelectorActive(10), false);
  assert.equal(isCcnaSelectorActive(10, true), true);
  for (const other of [7, 9, 11, null, undefined]) assert.equal(isCcnaSelectorActive(other, true), false);
});

test("l'URL accetta solo 1.1 e 2.0", () => {
  assert.equal(parseCcnaBlueprint("1.1"), "1.1");
  assert.equal(parseCcnaBlueprint("2.0"), "2.0");
  for (const bad of [null, undefined, "", "2", "3.0", "2.0;x", "<script>"]) assert.equal(parseCcnaBlueprint(bad), null);
});

test("le sessioni v1.1 gia' iniziate restano valide, la v2.0 e' separata", () => {
  assert.equal(mockStorageScope("ccna", "en", null), "mock-exam:ccna:en");
  assert.equal(mockStorageScope("ccna", "en", "1.1"), "mock-exam:ccna:en");
  assert.equal(mockStorageScope("ccna", "en", "2.0"), "mock-exam:ccna@2.0:en");
});

test("domande v1.1 non vengono mai presentate come v2.0", () => {
  for (const lang of LANGS) {
    assert.throws(() => assertServedBlueprint("2.0", { questions: [{}] }, lang), new RegExp("v2\\.0"));
    assert.doesNotThrow(() => assertServedBlueprint("2.0", { blueprint: "2.0" }, lang));
    assert.doesNotThrow(() => assertServedBlueprint("1.1", {}, lang));
    assert.doesNotThrow(() => assertServedBlueprint(null, {}, lang));
  }
});

test("503 v2.0: messaggio chiaro; rete e altri 5xx restano ritentabili; v1.1 non toccata", () => {
  const small = { status: 503, detail: { code: "CCNA_V2_BLUEPRINT_POOL_TOO_SMALL" } };
  assert.match(ccnaV2LoadError("2.0", small, "it")!.message, /v1\.1/);
  assert.equal(ccnaV2LoadError("2.0", { status: 500 }, "it"), null);
  assert.equal(ccnaV2LoadError("2.0", new TypeError("fetch failed"), "it"), null);
  assert.equal(ccnaV2LoadError("1.1", small, "it"), null);
  assert.equal(ccnaV2LoadError(null, small, "it"), null);
});

test("testi: quattro lingue, date Cisco giuste, nessuna offerta o prezzo", () => {
  const date = { it: ["2 febbraio 2027", "3 febbraio 2027"], en: ["February 2, 2027", "February 3, 2027"], fr: ["2 février 2027", "3 février 2027"], es: ["2 de febrero de 2027", "3 de febrero de 2027"] };
  for (const lang of LANGS) {
    const c = CCNA_VERSION_COPY[lang];
    assert.ok(c.versions["1.1"].when.includes(date[lang][0]));
    assert.ok(c.versions["2.0"].when.includes(date[lang][1]));
    assert.doesNotMatch(JSON.stringify(c), /€|premium|dolphin|octopus/i);
  }
});

test("la pagina non aggiunge parametri quando la v2.0 non e' stata scelta", () => {
  const api = readFileSync(new URL("../src/lib/apiClient.ts", import.meta.url), "utf8");
  assert.ok(api.includes('?lang=${lang}${blueprint ? `&blueprint=${blueprint}` : ""}`'));
});
