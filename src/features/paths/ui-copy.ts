// src/features/paths/ui-copy.ts
// Interface labels of the path maps. Editorial text is NOT here: each path keeps
// reading the copy already published on its page.

import type { Locale } from "@/lib/paths";
import type { MapCopy } from "./types";

export type PathUiCopy = Omit<MapCopy, "mapLabel"> & {
  questionsTemplate: string;
  labsTemplate: string;
  topicsReviewsTemplate: string;
  mapsCountTemplate: string;
  access: { quiz: string; preview: string; account: string };
  status: {
    complete: string;
    partialTemplate: string;
    quizOnly: string;
    noLanguage: string;
    unknown: string;
    tool: string;
  };
  openJobTrack: string;
  alternativeToTemplate: string;
  toolForTemplate: string;
  editorialTitle: string;
  preparationTime: string;
  recommended: string;
  alternativesLabel: string;
  commonMistakes: string;
  outcomes: string;
  reality: string;
  disclaimer: string;
};

export const PATH_UI: Record<Locale, PathUiCopy> = {
  it: {
    startQuestion: "Da dove parti?",
    selectHint: "Seleziona un nodo della mappa per vedere risorse e dettagli.",
    close: "Chiudi",
    or: "oppure",
    resourcesTitle: "Risorse",
    unavailable: "Non ancora disponibile",
    moreAboutLevel: "Approfondisci il livello",
    resourceCountTemplate: "{n} risorse su 6",
    legendTitle: "Legenda",
    legendSuggested: "Ordine consigliato",
    legendTool: "Strumento collegato",
    legendExit: "Altra direzione",
    orderNote: "L’ordine è consigliato, non obbligatorio.",
    resourceNames: { quiz: "Quiz", mock: "Simulazione d’esame", reviews: "Ripassi", guide: "Guida PDF", maps: "Mappe concettuali", labs: "Laboratori" },
    questionsTemplate: "{n} domande",
    labsTemplate: "{n} lab",
    topicsReviewsTemplate: "{n} ripassi",
    mapsCountTemplate: "{n} mappe",
    access: { quiz: "Gratis con limiti", preview: "Anteprima gratuita", account: "Gratuito con account" },
    status: {
      complete: "Tutte le risorse",
      partialTemplate: "{n} risorse su 6",
      quizOnly: "Solo quiz e simulazione",
      noLanguage: "Domande non disponibili in questa lingua",
      unknown: "Dati non disponibili al momento",
      tool: "Strumento di studio",
    },
    openJobTrack: "Apri il Job Track",
    alternativeToTemplate: "Alternativa a {name}",
    toolForTemplate: "Collegato a {name}",
    editorialTitle: "Il percorso in breve",
    preparationTime: "Tempo indicativo",
    recommended: "Certificazione consigliata",
    alternativesLabel: "Alternative possibili",
    commonMistakes: "Errori comuni",
    outcomes: "Risultati realistici",
    reality: "Nota realistica",
    disclaimer: "Una certificazione può dimostrare conoscenze, ma non garantisce automaticamente un lavoro.",
  },
  en: {
    startQuestion: "Where do you start?",
    selectHint: "Select a node on the map to see its resources and details.",
    close: "Close",
    or: "or",
    resourcesTitle: "Resources",
    unavailable: "Not available yet",
    moreAboutLevel: "More about this level",
    resourceCountTemplate: "{n} of 6 resources",
    legendTitle: "Legend",
    legendSuggested: "Suggested order",
    legendTool: "Linked tool",
    legendExit: "Other direction",
    orderNote: "The order is a suggestion, not a requirement.",
    resourceNames: { quiz: "Quiz", mock: "Mock exam", reviews: "Reviews", guide: "PDF guide", maps: "Concept maps", labs: "Labs" },
    questionsTemplate: "{n} questions",
    labsTemplate: "{n} labs",
    topicsReviewsTemplate: "{n} reviews",
    mapsCountTemplate: "{n} maps",
    access: { quiz: "Free with limits", preview: "Free preview", account: "Free with an account" },
    status: {
      complete: "All resources",
      partialTemplate: "{n} of 6 resources",
      quizOnly: "Quiz and mock exam only",
      noLanguage: "Questions not available in this language",
      unknown: "Data temporarily unavailable",
      tool: "Study tool",
    },
    openJobTrack: "Open the Job Track",
    alternativeToTemplate: "Alternative to {name}",
    toolForTemplate: "Linked to {name}",
    editorialTitle: "The path in short",
    preparationTime: "Estimated preparation",
    recommended: "Recommended certification",
    alternativesLabel: "Possible alternatives",
    commonMistakes: "Common mistakes",
    outcomes: "Realistic outcomes",
    reality: "Reality check",
    disclaimer: "A certification can demonstrate knowledge, but it does not automatically guarantee a job.",
  },
  fr: {
    startQuestion: "Où commencez-vous ?",
    selectHint: "Sélectionnez un nœud de la carte pour voir ses ressources et ses détails.",
    close: "Fermer",
    or: "ou",
    resourcesTitle: "Ressources",
    unavailable: "Pas encore disponible",
    moreAboutLevel: "En savoir plus sur ce niveau",
    resourceCountTemplate: "{n} ressources sur 6",
    legendTitle: "Légende",
    legendSuggested: "Ordre conseillé",
    legendTool: "Outil associé",
    legendExit: "Autre direction",
    orderNote: "L’ordre est conseillé, pas obligatoire.",
    resourceNames: { quiz: "Quiz", mock: "Examen blanc", reviews: "Révisions", guide: "Guide PDF", maps: "Cartes conceptuelles", labs: "Laboratoires" },
    questionsTemplate: "{n} questions",
    labsTemplate: "{n} labs",
    topicsReviewsTemplate: "{n} révisions",
    mapsCountTemplate: "{n} cartes",
    access: { quiz: "Gratuit avec limites", preview: "Aperçu gratuit", account: "Gratuit avec un compte" },
    status: {
      complete: "Toutes les ressources",
      partialTemplate: "{n} ressources sur 6",
      quizOnly: "Quiz et examen blanc uniquement",
      noLanguage: "Questions non disponibles dans cette langue",
      unknown: "Données momentanément indisponibles",
      tool: "Outil d’étude",
    },
    openJobTrack: "Ouvrir le Job Track",
    alternativeToTemplate: "Alternative à {name}",
    toolForTemplate: "Associé à {name}",
    editorialTitle: "Le parcours en bref",
    preparationTime: "Temps de préparation indicatif",
    recommended: "Certification recommandée",
    alternativesLabel: "Alternatives possibles",
    commonMistakes: "Erreurs fréquentes",
    outcomes: "Résultats réalistes",
    reality: "Point de vigilance",
    disclaimer: "Une certification peut démontrer des connaissances, mais ne garantit pas automatiquement un emploi.",
  },
  es: {
    startQuestion: "¿Por dónde empiezas?",
    selectHint: "Selecciona un nodo del mapa para ver sus recursos y detalles.",
    close: "Cerrar",
    or: "o",
    resourcesTitle: "Recursos",
    unavailable: "Aún no disponible",
    moreAboutLevel: "Más sobre este nivel",
    resourceCountTemplate: "{n} de 6 recursos",
    legendTitle: "Leyenda",
    legendSuggested: "Orden recomendado",
    legendTool: "Herramienta vinculada",
    legendExit: "Otra dirección",
    orderNote: "El orden es una recomendación, no un requisito.",
    resourceNames: { quiz: "Test", mock: "Simulacro de examen", reviews: "Repasos", guide: "Guía PDF", maps: "Mapas conceptuales", labs: "Laboratorios" },
    questionsTemplate: "{n} preguntas",
    labsTemplate: "{n} labs",
    topicsReviewsTemplate: "{n} repasos",
    mapsCountTemplate: "{n} mapas",
    access: { quiz: "Gratis con límites", preview: "Vista previa gratuita", account: "Gratis con cuenta" },
    status: {
      complete: "Todos los recursos",
      partialTemplate: "{n} de 6 recursos",
      quizOnly: "Solo test y simulacro",
      noLanguage: "Preguntas no disponibles en este idioma",
      unknown: "Datos no disponibles en este momento",
      tool: "Herramienta de estudio",
    },
    openJobTrack: "Abrir el Job Track",
    alternativeToTemplate: "Alternativa a {name}",
    toolForTemplate: "Vinculado a {name}",
    editorialTitle: "La ruta en breve",
    preparationTime: "Tiempo estimado de preparación",
    recommended: "Certificación recomendada",
    alternativesLabel: "Alternativas posibles",
    commonMistakes: "Errores comunes",
    outcomes: "Resultados realistas",
    reality: "Nota realista",
    disclaimer: "Una certificación puede demostrar conocimientos, pero no garantiza automáticamente un empleo.",
  },
};
