// Testi pubblici specifici di AI-103 (slug storico azure-ai-102-*).
// Le superfici generiche (CTA Premium, simulazione d'esame) usano qui un lessico di pratica a tempo.
// Nessun'altra certificazione usa questo modulo.

export const AI103_SLUG = "azure-ai-102-ai-engineer-associate";

export type Ai103Lang = "it" | "en" | "fr" | "es";

export const isAi103Slug = (slug: string | null | undefined): boolean => slug === AI103_SLUG;

export const AI103_DISPLAY_NAME = "AI-103";

/** Titolo della card Premium nella pagina certificazione (al posto di "Preparazione completa per …"). */
export const AI103_PREMIUM_TITLE: Record<Ai103Lang, string> = {
  it: "Risorse Premium per AI-103",
  en: "Premium resources for AI-103",
  fr: "Ressources Premium pour AI-103",
  es: "Recursos Premium para AI-103",
};

/** Nome pubblico mostrato nell'intestazione del motore quiz (sostituisce quello ricavato dallo slug). */
export const AI103_ENGINE_CERT_NAME = "AI-103 AI Apps and Agents Developer";

/**
 * Etichette del motore quiz per la sessione a tempo AI-103. Solo testo: non cambiano timer,
 * salvataggio, valutazione. Le altre certificazioni non passano `mockLabels` e restano invariate.
 */
export const AI103_ENGINE_LABELS: Record<
  Ai103Lang,
  { contextBadge: string; modeBadge: string; practiceBadge: string; notice: string; noticeSub: string; reviewNote: string }
> = {
  it: {
    contextBadge: "SESSIONE DI PRATICA",
    modeBadge: "PRATICA A TEMPO",
    practiceBadge: "Sessione di pratica",
    notice: "Pratica a tempo: niente feedback immediato",
    noticeSub: "Concentrati su tempo e precisione. Potrai rivedere le risposte alla fine.",
    reviewNote: "Rivedi ogni domanda della sessione con la tua risposta e quella corretta. Incluso in Premium.",
  },
  en: {
    contextBadge: "PRACTICE SESSION",
    modeBadge: "TIMED PRACTICE",
    practiceBadge: "Practice session",
    notice: "Timed practice: no instant feedback",
    noticeSub: "Focus on time and accuracy. You can review your answers at the end.",
    reviewNote: "Review every question of the session with your answer and the correct one. Included in Premium.",
  },
  fr: {
    contextBadge: "SESSION D'ENTRAÎNEMENT",
    modeBadge: "ENTRAÎNEMENT CHRONOMÉTRÉ",
    practiceBadge: "Session d'entraînement",
    notice: "Entraînement chronométré : aucun retour immédiat",
    noticeSub: "Concentre-toi sur le temps et la précision. Tu pourras revoir tes réponses à la fin.",
    reviewNote: "Revois chaque question de la session avec ta réponse et la bonne réponse. Inclus dans Premium.",
  },
  es: {
    contextBadge: "SESIÓN DE PRÁCTICA",
    modeBadge: "PRÁCTICA CRONOMETRADA",
    practiceBadge: "Sesión de práctica",
    notice: "Práctica cronometrada: sin feedback inmediato",
    noticeSub: "Concéntrate en el tiempo y la precisión. Podrás revisar tus respuestas al final.",
    reviewNote: "Revisa cada pregunta de la sesión con tu respuesta y la correcta. Incluido en Premium.",
  },
};

/** Simulazione d'esame: sessione a tempo, senza dichiarare di replicare l'esame ufficiale. */
export const AI103_MOCK_COPY: Record<
  Ai103Lang,
  { badge: string; title: (name: string) => string; desc: string; note: string }
> = {
  it: {
    badge: "🛡️ Sessione di pratica a tempo",
    title: (n) => `Sessione di pratica a tempo — ${n}`,
    desc: "Sessione di pratica a tempo sul banco di domande AI-103.",
    note: "Timer attivo e punteggio finale; rivedi le risposte alla fine.",
  },
  en: {
    badge: "🛡️ Timed practice session",
    title: (n) => `Timed practice session — ${n}`,
    desc: "Timed practice session on the AI-103 question bank.",
    note: "Timer on and final score; review your answers at the end.",
  },
  fr: {
    badge: "🛡️ Session d'entraînement chronométrée",
    title: (n) => `Session d'entraînement chronométrée — ${n}`,
    desc: "Session d'entraînement chronométrée sur la banque de questions AI-103.",
    note: "Chronomètre actif et score final ; revoyez vos réponses à la fin.",
  },
  es: {
    badge: "🛡️ Sesión de práctica cronometrada",
    title: (n) => `Sesión de práctica cronometrada — ${n}`,
    desc: "Sesión de práctica cronometrada con el banco de preguntas AI-103.",
    note: "Temporizador activo y puntuación final; revisa tus respuestas al final.",
  },
};

/** Metadata (noindex) della pagina di simulazione. */
export const AI103_MOCK_META: Record<Ai103Lang, { title: string; description: string }> = {
  it: { title: "Sessione di pratica a tempo AI-103 | CertifyQuiz", description: "Sessione di pratica a tempo sul banco di domande AI-103." },
  en: { title: "AI-103 Timed Practice Session | CertifyQuiz", description: "Timed practice session on the AI-103 question bank." },
  fr: { title: "Session d'entraînement chronométrée AI-103 | CertifyQuiz", description: "Session d'entraînement chronométrée sur la banque de questions AI-103." },
  es: { title: "Sesión de práctica cronometrada AI-103 | CertifyQuiz", description: "Sesión de práctica cronometrada con el banco de preguntas AI-103." },
};
