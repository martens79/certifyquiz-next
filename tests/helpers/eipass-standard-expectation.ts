// Expected public state of EIPASS Standard, derived from the module registry (the single source of truth), shared by the
// production smoke (scripts/verify-eipass-standard-coming-soon.mjs, run through tsx) and the Playwright browser spec.
//
// Two states are supported and BOTH are asserted for real (nothing is skipped or relaxed):
//   - dormant: every module "Prossimamente", no link to any topic, no availability statement;
//   - partial: only the modules with status "available" + a valid topicId are links to /it/quiz/topic/<id>, every
//     other module stays disabled, and the copy describes a short practice, never an official exam simulation.
// Reminder: no status panel exists any more; the landing is presented like every other certification.
// The wording is spelled out here as literals (not read back from eipassStandardCopy), so a copy regression is caught.
import {
  EIPASS_STANDARD_MODULES,
  getEipassStandardModuleHref,
  isEipassStandardModuleAvailable,
  type EipassStandardModule,
} from "../../src/lib/eipass-standard";

export function eipassStandardExpectation(modules: ReadonlyArray<EipassStandardModule> = EIPASS_STANDARD_MODULES) {
  const list = modules.map((m) => ({
    number: m.number,
    title: m.title,
    available: isEipassStandardModuleAvailable(m),
    href: getEipassStandardModuleHref(m),
  }));
  const availableHrefs = list.filter((m) => m.available).map((m) => m.href as string);
  const dormant = availableHrefs.length === 0;
  const complete = availableHrefs.length === list.length;   // all seven modules available: nothing may say that other modules are still in preparation
  return {
    dormant,
    modules: list,
    /** Links to practice topics that must exist in the landing content (none when dormant). */
    availableHrefs,
    availableCount: availableHrefs.length,
    disabledCount: list.length - availableHrefs.length,
    /** Status panel, orange badge and catalogue/pointer pills "Moduli disponibili" were removed: none may be rendered. */
    removedLabels: [/Moduli disponibili/, /Primo modulo disponibile/],
    /** Phrases that must appear in the landing content. */
    mustSay: dormant
      ? [/quiz di preparazione sono in arrivo/]
      : complete
        ? [/quiz di preparazione indipendenti/, /tutti e sette i moduli/]
        : [/esercitazion[ei] indipendent[ei]/, /Gli altri moduli sono in preparazione/],
    /** Phrases that must NOT appear in the landing content. */
    mustNotSay: dormant
      ? [/Primo modulo disponibile/, /Inizia l'esercitazione/, /\bDisponibile\b/]
      : complete
        ? [/solo informativa/, /non sono ancora disponibili quiz/, /Quiz di preparazione in arrivo/, /in preparazione/i, /Moduli disponibili/, /esercitazion[ei] brev[ei]/, /poche domande/, /non copre l'intero programma/]
        : [/solo informativa/, /non sono ancora disponibili quiz/, /Quiz di preparazione in arrivo/],
    /** Never allowed, in either state: promises, exam simulation, guarantees, unvalidated levels. */
    neverSay: [
      /Inizia il quiz|Avvia (il )?quiz|Passa a Premium|Preparazione completa|Acquista|€/i,
      /simulazione (ufficiale )?d.esame|simula l.esame|garantit[oi] il superamento|supererai|certificazione garantita/i,
      /livello (base|intermedio|avanzato)/i,
    ],
  };
}
