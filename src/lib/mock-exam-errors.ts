import type { Locale } from "@/lib/quiz-types";
import { isTransientFetchError } from "@/lib/quiz-session";
import { PHASE_EXAM_COPY } from "@/lib/phase-exam-specs";
import { APPLE_DEVICE_SUPPORT_MOCK_NOTICE } from "@/lib/apple-device-support-release";

const BLUEPRINT_UNAVAILABLE: Record<Locale, string> = {
  it: "La simulazione d'esame non è temporaneamente disponibile per questa lingua. Riprova più tardi.",
  en: "The mock exam is temporarily unavailable for this language. Please try again later.",
  fr: "L'examen blanc est temporairement indisponible dans cette langue. Veuillez réessayer plus tard.",
  es: "La simulación de examen no está disponible temporalmente en este idioma. Inténtalo de nuevo más tarde.",
};

export function getMockExamLoadError(error: unknown, lang: Locale): string | null {
  const detail = (error as { detail?: { code?: unknown } } | null)?.detail;
  if (detail?.code === "MOCK_EXAM_FIRST_PACKAGE_UNAVAILABLE") return APPLE_DEVICE_SUPPORT_MOCK_NOTICE[lang];
  if (detail?.code === "PHASE_REQUIRED") return (PHASE_EXAM_COPY[lang] ?? PHASE_EXAM_COPY.en).choosePhase;
  return detail?.code === "CEH_BLUEPRINT_POOL_TOO_SMALL"
    ? BLUEPRINT_UNAVAILABLE[lang] ?? BLUEPRINT_UNAVAILABLE.en
    : null;
}

/**
 * Mock exam: gli errori temporanei di caricamento (429/5xx/timeout/rete)
 * devono arrivare al QuizEngine, che li gestisce senza chiudere il tentativo
 * attivo. Gli errori con messaggio localizzato restano espliciti; tutti gli
 * altri errori vengono comunque propagati (mai mascherati come pool vuoto).
 */
export function rethrowMockExamLoadError(error: unknown, lang: Locale): never {
  if (isTransientFetchError(error)) throw error;
  const message = getMockExamLoadError(error, lang);
  if (message) throw new Error(message);
  throw error;
}
