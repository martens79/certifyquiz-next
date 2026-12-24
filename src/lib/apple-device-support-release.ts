import type { Locale } from "@/lib/quiz-types";

export const APPLE_DEVICE_SUPPORT_SLUG = "apple-device-support";

/** Mostrato solo se il backend risponde 409 (simulazione spenta: ACSP_BLUEPRINT_ENABLED diverso da 1). */
export const APPLE_DEVICE_SUPPORT_MOCK_NOTICE: Record<Locale, string> = {
  it: "Simulazione d'esame non disponibile in questo momento. Usa i quiz per topic o l'allenamento misto.",
  en: "Mock exam not available right now. Use topic quizzes or mixed training.",
  fr: "Examen blanc indisponible pour le moment. Utilisez les quiz par sujet ou l'entraînement mixte.",
  es: "Simulación de examen no disponible en este momento. Usa los quizzes por tema o el entrenamiento mixto.",
};

/**
 * Durata, numero indicativo di domande e soglia vengono da Apple (sup030, letto il 2026-12-23).
 * La distribuzione per argomento è una scelta di CertifyQuiz: Apple non pubblica pesi per area.
 */
export const APPLE_DEVICE_SUPPORT_MOCK_COPY: Record<Locale, { title: string; desc: string; note: string }> = {
  it: {
    title: "Simulazione d'esame — Apple Device Support",
    desc: "80 domande in 120 minuti, senza feedback immediato. Soglia di superamento: 75%.",
    note: "Durata, numero di domande e soglia seguono le indicazioni pubblicate da Apple. Apple non pubblica i pesi per area: la distribuzione tra i nove argomenti è una scelta didattica di CertifyQuiz. L'esame ufficiale include anche domande a risposta multipla; qui sono tutte a risposta singola.",
  },
  en: {
    title: "Mock Exam — Apple Device Support",
    desc: "80 questions in 120 minutes, with no immediate feedback. Passing score: 75%.",
    note: "Duration, question count and passing score follow Apple's published details. Apple does not publish weights by area: the split across the nine topics is CertifyQuiz's own study choice. The official exam also includes multiple-select questions; here every question has a single answer.",
  },
  fr: {
    title: "Examen blanc — Apple Device Support",
    desc: "80 questions en 120 minutes, sans retour immédiat. Seuil de réussite : 75 %.",
    note: "La durée, le nombre de questions et le seuil suivent les informations publiées par Apple. Apple ne publie pas de pondération par domaine : la répartition entre les neuf sujets est un choix pédagogique de CertifyQuiz. L'examen officiel comporte aussi des questions à réponses multiples ; ici, chaque question a une seule réponse.",
  },
  es: {
    title: "Simulación de examen — Apple Device Support",
    desc: "80 preguntas en 120 minutos, sin retroalimentación inmediata. Puntuación mínima: 75 %.",
    note: "La duración, el número de preguntas y la puntuación mínima siguen los datos publicados por Apple. Apple no publica pesos por área: el reparto entre los nueve temas es una decisión didáctica de CertifyQuiz. El examen oficial también incluye preguntas de respuesta múltiple; aquí todas tienen una sola respuesta.",
  },
};
