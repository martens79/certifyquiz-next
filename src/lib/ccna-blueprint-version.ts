import type { Locale } from "@/lib/quiz-types";
import { isTransientFetchError } from "@/lib/quiz-session";

/**
 * Scelta fra CCNA 200-301 v1.1 e v2.0 nella simulazione d'esame.
 *
 * SPENTA finche' NEXT_PUBLIC_CCNA_V2_SELECTOR_ENABLED non vale "1": la pagina resta quella di sempre.
 * Va accesa solo DOPO il backend (CCNA_V2_BLUEPRINT_ENABLED=1), con le domande v2.0 approvate e attive.
 * Se l'ordine venisse invertito, assertServedBlueprint impedisce di mostrare domande v1.1 con l'etichetta v2.0.
 *
 * Stessa certificazione (10), stesse regole di accesso e stessi pacchetti: cambia solo quali domande si estraggono.
 */
export const CCNA_CERT_ID = 10;
export type CcnaBlueprint = "1.1" | "2.0";

export const CCNA_V2_SELECTOR_ENABLED = process.env.NEXT_PUBLIC_CCNA_V2_SELECTOR_ENABLED === "1";

export function isCcnaSelectorActive(certificationId: number | null | undefined, enabled = CCNA_V2_SELECTOR_ENABLED): boolean {
  return enabled && certificationId === CCNA_CERT_ID;
}

/** Solo i due valori previsti: qualsiasi altra cosa nell'URL equivale a "non ancora scelto". */
export function parseCcnaBlueprint(value: string | null | undefined): CcnaBlueprint | null {
  return value === "1.1" || value === "2.0" ? value : null;
}

/**
 * La v1.1 mantiene lo scope di oggi, cosi' una simulazione gia' iniziata riprende da dove era.
 * La v2.0 ha il suo: domande, risposte e timer delle due versioni non si mescolano.
 */
export function mockStorageScope(slug: string, lang: string, blueprint: CcnaBlueprint | null): string {
  return blueprint === "2.0" ? `mock-exam:${slug}@2.0:${lang}` : `mock-exam:${slug}:${lang}`;
}

export const CCNA_VERSION_COPY: Record<Locale, {
  heading: string; intro: string; same: string; change: string; unavailable: string;
  versions: Record<CcnaBlueprint, { label: string; when: string }>;
}> = {
  it: {
    heading: "Quale versione dell'esame prepari?",
    intro: "Conta il giorno in cui sosterrai l'esame, non quello dell'iscrizione.",
    same: "Il codice resta 200-301. Il tuo accesso vale per entrambe le versioni.",
    change: "Cambia versione",
    unavailable: "La simulazione CCNA v2.0 non è ancora disponibile in questa lingua. Puoi scegliere la v1.1.",
    versions: {
      "1.1": { label: "CCNA v1.1", when: "Esami fino al 2 febbraio 2027" },
      "2.0": { label: "CCNA v2.0", when: "Esami dal 3 febbraio 2027" },
    },
  },
  en: {
    heading: "Which exam version are you preparing for?",
    intro: "What counts is the day you sit the exam, not the day you book it.",
    same: "The code is still 200-301. Your access covers both versions.",
    change: "Change version",
    unavailable: "The CCNA v2.0 mock exam isn't available in this language yet. You can choose v1.1.",
    versions: {
      "1.1": { label: "CCNA v1.1", when: "Exams through February 2, 2027" },
      "2.0": { label: "CCNA v2.0", when: "Exams from February 3, 2027" },
    },
  },
  fr: {
    heading: "Quelle version de l'examen préparez-vous ?",
    intro: "C'est le jour de l'examen qui compte, pas celui de l'inscription.",
    same: "Le code reste 200-301. Votre accès couvre les deux versions.",
    change: "Changer de version",
    unavailable: "L'examen blanc CCNA v2.0 n'est pas encore disponible dans cette langue. Vous pouvez choisir la v1.1.",
    versions: {
      "1.1": { label: "CCNA v1.1", when: "Examens jusqu'au 2 février 2027" },
      "2.0": { label: "CCNA v2.0", when: "Examens à partir du 3 février 2027" },
    },
  },
  es: {
    heading: "¿Qué versión del examen preparas?",
    intro: "Cuenta el día en que haces el examen, no el de la inscripción.",
    same: "El código sigue siendo 200-301. Tu acceso cubre las dos versiones.",
    change: "Cambiar de versión",
    unavailable: "El simulacro CCNA v2.0 todavía no está disponible en este idioma. Puedes elegir la v1.1.",
    versions: {
      "1.1": { label: "CCNA v1.1", when: "Exámenes hasta el 2 de febrero de 2027" },
      "2.0": { label: "CCNA v2.0", when: "Exámenes desde el 3 de febrero de 2027" },
    },
  },
};

const copyFor = (lang: Locale) => CCNA_VERSION_COPY[lang] ?? CCNA_VERSION_COPY.en;

/**
 * Un backend con la v2.0 spenta ignora il parametro e risponde con domande v1.1.
 * Senza la conferma esplicita ("blueprint": "2.0") la simulazione non parte.
 */
export function assertServedBlueprint(requested: CcnaBlueprint | null, response: unknown, lang: Locale): void {
  if (requested !== "2.0") return;
  if ((response as { blueprint?: unknown } | null)?.blueprint !== "2.0") throw new Error(copyFor(lang).unavailable);
}

/** 503 del backend quando le domande v2.0 approvate non bastano: e' uno stato, non un guasto di rete da ritentare. */
export function ccnaV2LoadError(requested: CcnaBlueprint | null, error: unknown, lang: Locale): Error | null {
  if (requested !== "2.0") return null;
  const code = String((error as { detail?: { code?: unknown } } | null)?.detail?.code ?? "");
  if (code.startsWith("CCNA_V2_")) return new Error(copyFor(lang).unavailable);
  if (isTransientFetchError(error)) return null;
  return error instanceof Error ? error : null;
}
