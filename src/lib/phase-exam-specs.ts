// src/lib/phase-exam-specs.ts
// Simulazioni d'esame PER FASE (una prova indipendente per fase). Solo testi e timer:
// numero di domande, selezione e soglia li decide il server (backend services/phaseExamSpecs.js).
// Va acceso insieme al backend: qui NEXT_PUBLIC_PEKIT_PHASE_EXAMS_ENABLED, la' PEKIT_PHASE_EXAMS_ENABLED.
import type { Locale } from "@/lib/quiz-types";

export type PhaseExam = { phaseKey: string; name: string; questions: number; durationSec: number };
export type PhaseExamConfig = { label: string; passPct: number; enabled: boolean; phases: PhaseExam[] };

const DURATION_SEC = 45 * 60;

// Chiave = certification_id.
export const PHASE_EXAMS_BY_CERT_ID: Record<number, PhaseExamConfig> = {
  5: {
    label: "PEKIT Expert",
    passPct: 70,
    enabled: process.env.NEXT_PUBLIC_PEKIT_PHASE_EXAMS_ENABLED === "1",
    phases: [
      { phaseKey: "f1", name: "Cominciare le operazioni", questions: 36, durationSec: DURATION_SEC },
      { phaseKey: "f2", name: "Vivere in connessione", questions: 36, durationSec: DURATION_SEC },
      { phaseKey: "f3", name: "Esperienza multimediale", questions: 36, durationSec: DURATION_SEC },
      { phaseKey: "f4", name: "Diventare esperti", questions: 36, durationSec: DURATION_SEC },
    ],
  },
};

export function getPhaseExamConfig(certificationId: number | null | undefined): PhaseExamConfig | null {
  const config = certificationId ? PHASE_EXAMS_BY_CERT_ID[certificationId] : undefined;
  return config?.enabled ? config : null;
}

type PhaseExamCopy = {
  title: string;
  phase: string;
  intro: (questions: number, minutes: number, passPct: number) => string;
  threshold: (passPct: number) => string;
  typesNote: string;
  choosePhase: string;
};

export const PHASE_EXAM_COPY: Record<Locale, PhaseExamCopy> = {
  it: {
    title: "Simulazioni d'esame",
    phase: "Fase",
    intro: (q, m, p) => `Ogni fase ha la sua simulazione indipendente: ${q} domande, ${m} minuti, soglia di superamento ${p}%.`,
    threshold: (p) => `Soglia di superamento: ${p}%.`,
    typesNote: "La simulazione usa domande a risposta singola; l'esame ufficiale prevede anche altri tipi di quesito e simulazioni software.",
    choosePhase: "Questa certificazione ha una simulazione per ogni fase: aprila dalla pagina Simulazioni d'esame.",
  },
  en: {
    title: "Mock exams",
    phase: "Phase",
    intro: (q, m, p) => `Each phase has its own independent mock exam: ${q} questions, ${m} minutes, ${p}% pass mark.`,
    threshold: (p) => `Pass mark: ${p}%.`,
    typesNote: "The mock exam uses single-answer questions; the official exam also includes other question types and software simulations.",
    choosePhase: "This certification has one mock exam per phase: open it from the Mock Exam page.",
  },
  fr: {
    title: "Examens blancs",
    phase: "Phase",
    intro: (q, m, p) => `Chaque phase a son propre examen blanc : ${q} questions, ${m} minutes, seuil de réussite de ${p} %.`,
    threshold: (p) => `Seuil de réussite : ${p} %.`,
    typesNote: "L'examen blanc utilise des questions à réponse unique ; l'examen officiel comprend aussi d'autres types de questions et des simulations logicielles.",
    choosePhase: "Cette certification propose un examen blanc par phase : ouvrez-le depuis la page Examen blanc.",
  },
  es: {
    title: "Simulaciones de examen",
    phase: "Fase",
    intro: (q, m, p) => `Cada fase tiene su propia simulación independiente: ${q} preguntas, ${m} minutos, umbral de aprobación del ${p} %.`,
    threshold: (p) => `Umbral de aprobación: ${p} %.`,
    typesNote: "La simulación usa preguntas de respuesta única; el examen oficial incluye también otros tipos de pregunta y simulaciones de software.",
    choosePhase: "Esta certificación tiene una simulación por fase: ábrela desde la página Simulación de examen.",
  },
};
