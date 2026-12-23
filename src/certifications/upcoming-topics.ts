// Argomenti previsti dal programma ufficiale ma NON ancora disponibili su CertifyQuiz.
//
// Registro di sola presentazione, separato di proposito da `data.topics`:
// - nessun ID, nessuna riga nel database, nessuna rotta: qui non esiste nulla da avviare;
// - `data.topics`, i topic del backend, i conteggi, i progressi, il box di pratica, la sitemap, i diritti
//   e le simulazioni non lo leggono mai, quindi non possono cambiare per effetto di una voce qui presente.
//
// Quando il backend pubblica il topic, la voce sparisce da sola: il confronto e' sullo slug previsto
// (`plannedSlug`), lo stesso che la migrazione del topic dovra' usare. Poi la voce si puo' rimuovere.

import type { Lang, LocalizedText } from "./types";

export type UpcomingTopic = Readonly<{
  /** Chiave interna stabile. NON e' un ID di database. */
  key: string;
  title: LocalizedText;
  summary: LocalizedText;
  /** Slug previsti: servono solo a riconoscere il topic quando il backend lo pubblichera'. Mai usati come link. */
  plannedSlug: Readonly<Record<Lang, string>>;
}>;

export const UPCOMING_TOPICS: Readonly<Record<string, ReadonlyArray<UpcomingTopic>>> = {
  // Cloud Digital Leader, exam guide in vigore dal 2026-08-12: sezioni 3 e 4.
  "google-cloud-digital-leader": [
    {
      key: "gcdl-ai",
      title: {
        it: "Innovare con l'intelligenza artificiale di Google Cloud",
        en: "Innovating with Google Cloud artificial intelligence",
        fr: "Innover avec l'intelligence artificielle de Google Cloud",
        es: "Innovar con la inteligencia artificial de Google Cloud",
      },
      summary: {
        it: "Fondamenti di AI e machine learning, AI generativa e agentica, AI responsabile, scelta tra API pronte e modelli su misura.",
        en: "AI and machine learning fundamentals, generative and agentic AI, responsible AI, choosing between ready-made APIs and custom models.",
        fr: "Bases de l'IA et du machine learning, IA générative et agentique, IA responsable, choix entre API prêtes à l'emploi et modèles sur mesure.",
        es: "Fundamentos de IA y machine learning, IA generativa y agéntica, IA responsable, elección entre API listas para usar y modelos a medida.",
      },
      plannedSlug: {
        it: "innovare-con-intelligenza-artificiale-google-cloud",
        en: "innovating-with-google-cloud-artificial-intelligence",
        fr: "innover-avec-intelligence-artificielle-google-cloud",
        es: "innovar-con-inteligencia-artificial-google-cloud",
      },
    },
    {
      key: "gcdl-modernization",
      title: {
        it: "Modernizzare infrastruttura e applicazioni con Google Cloud",
        en: "Modernizing infrastructure and applications with Google Cloud",
        fr: "Moderniser l'infrastructure et les applications avec Google Cloud",
        es: "Modernizar la infraestructura y las aplicaciones con Google Cloud",
      },
      summary: {
        it: "Strategie di migrazione, macchine virtuali, container e serverless, ambienti ibridi e multicloud, valore delle API.",
        en: "Migration strategies, virtual machines, containers and serverless, hybrid and multicloud environments, the value of APIs.",
        fr: "Stratégies de migration, machines virtuelles, conteneurs et serverless, environnements hybrides et multicloud, valeur des API.",
        es: "Estrategias de migración, máquinas virtuales, contenedores y serverless, entornos híbridos y multicloud, valor de las API.",
      },
      plannedSlug: {
        it: "modernizzare-infrastruttura-e-applicazioni-google-cloud",
        en: "modernizing-infrastructure-and-applications-google-cloud",
        fr: "moderniser-infrastructure-et-applications-google-cloud",
        es: "modernizar-infraestructura-y-aplicaciones-google-cloud",
      },
    },
  ],
};

/** Voci ancora da mostrare: quelle gia' pubblicate dal backend (stesso slug nella lingua) sono escluse. */
export function getUpcomingTopics(
  certificationSlug: string,
  lang: Lang,
  publishedTopicSlugs: ReadonlyArray<string | null | undefined> = []
): ReadonlyArray<UpcomingTopic> {
  const published = new Set(publishedTopicSlugs.filter(Boolean));
  return (UPCOMING_TOPICS[certificationSlug] ?? []).filter((topic) => !published.has(topic.plannedSlug[lang]));
}
