import assert from "node:assert/strict";
import test from "node:test";

import {
  EIPASS_STANDARD_MODULES,
  eipassStandardCopy,
  hasAvailableEipassStandardModule,
} from "../src/lib/eipass-standard.ts";

const dormant = EIPASS_STANDARD_MODULES.map((m) => ({ ...m, status: "coming_soon" as const, topicId: undefined }));
const withModule2 = dormant.map((m) => (m.number === 2 ? { ...m, status: "available" as const, topicId: 570 } : m));
const withoutTopicId = dormant.map((m) => (m.number === 2 ? { ...m, status: "available" as const, topicId: undefined } : m));

test("copy, dormant: exactly the original 'in arrivo' wording", () => {
  const c = eipassStandardCopy(dormant);
  assert.equal(c.partial, false);
  assert.equal(c.ogSubtitle, "Quiz di preparazione in arrivo");
  assert.equal(c.metaTitle, "EIPASS Standard: 7 moduli e quiz in arrivo | CertifyQuiz");
  // #264 (07/12/2026) ha tolto il "No." iniziale; il fatto (quiz non ancora disponibili) deve restare.
  assert.match(c.faqAnswer, /^I quiz di preparazione sono in arrivo\./);
});

test("copy, module 2 available: nothing says 'no quiz yet', nothing promises an exam simulation or a result", () => {
  const c = eipassStandardCopy(withModule2);
  assert.equal(c.partial, true);
  const all = Object.values(c).filter((v): v is string => typeof v === "string").join("\n");
  assert.doesNotMatch(all, /non sono ancora disponibili quiz|sono in arrivo|quiz in arrivo|solo informativa|solo la pagina informativa/i);
  assert.match(all, /Modulo 2/);
  assert.match(all, /un'esercitazione per il Modulo 2/i);
  // "simulazione" may appear only negated ("non è una simulazione")
  for (const m of all.matchAll(/simulazion\w*/gi)) {
    const before = all.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    assert.match(before, /non (è )?una $/, `unnegated: ${before}${m[0]}`);
  }
  assert.doesNotMatch(all, /garantit\w+ (il )?superamento(?!\.)|supera(re)? l'esame|partner|ufficiale CERTIPASS|certificat[oi] da CERTIPASS/i);
  // #264: niente piu' avvertenze esplicite. Resta il requisito di fondo: esercitazioni presentate come indipendenti.
  assert.match(all, /esercitazioni indipendenti/i);
  assert.match(all, /gli altri moduli sono in preparazione|Gli altri moduli sono in preparazione/);
});

test("copy: SEO lengths stay within the usual limits in both states", () => {
  for (const mods of [dormant, withModule2]) {
    const c = eipassStandardCopy(mods);
    assert.ok(c.metaTitle.length <= 65, `title ${c.metaTitle.length}`);
    assert.ok(c.metaDescription.length <= 170, `description ${c.metaDescription.length}`);
  }
});

test("a module 'available' without a valid topic id changes nothing", () => {
  assert.equal(hasAvailableEipassStandardModule(withoutTopicId), false);
  assert.deepEqual(eipassStandardCopy(withoutTopicId), eipassStandardCopy(dormant));
});

test("copy, all seven modules available: nothing says other modules are still in preparation or that quizzes are coming", () => {
  const allAvailable = EIPASS_STANDARD_MODULES.map((m, i) => ({ ...m, status: "available" as const, topicId: 569 + i }));
  const c = eipassStandardCopy(allAvailable);
  assert.deepEqual(eipassStandardCopy(), c, "the production registry is the all-available state");
  assert.equal(c.partial, true);
  const all = Object.values(c).filter((v): v is string => typeof v === "string").join("\n");
  assert.match(all, /tutti e sette i moduli/);
  assert.match(all, /quiz di preparazione indipendenti/i);
  // #264: tolte le due avvertenze. Nessuna promessa di rilascio o di esito puo' prendere il loro posto.
  assert.doesNotMatch(all, /rilascia (la|una) certificazione|garanti\w+/i);
  assert.doesNotMatch(all, /in preparazione|in arrivo|solo informativa|non sono ancora disponibili quiz|altri moduli/i);
  assert.doesNotMatch(all, /Moduli disponibili|brev[ei]|poche domande|non copre l'intero programma|Per ora/i, "nothing undervalues the available offer");
  assert.ok(!("statusLabel" in c) && !("panelText" in c) && !("pointerLabel" in c) && !("cardPill" in c), "no status panel, badge or pill copy exists any more");
  for (const m of all.matchAll(/simulazion\w*/gi)) {
    const before = all.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    assert.match(before, /non (è )?una $/, `unnegated: ${before}${m[0]}`);
  }
  assert.doesNotMatch(all, /garantit\w+ (il )?superamento(?!\.)|supera(re)? l'esame|partner|ufficiale CERTIPASS|certificat[oi] da CERTIPASS/i);
  assert.ok(c.metaTitle.length <= 65 && c.metaDescription.length <= 170);
  // six of seven (as before this change) still says the remaining module is in preparation
  const sixOfSeven = allAvailable.map((m) => (m.number === 6 ? { ...m, status: "coming_soon" as const, topicId: undefined } : m));
  assert.match(eipassStandardCopy(sixOfSeven).description, /moduli 1, 2, 3, 4, 5 e 7\. Gli altri moduli sono in preparazione/);
});
