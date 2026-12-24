// Argomenti del programma ufficiale non ancora disponibili: ognuno "In preparazione" con pulsante DISABILITATO.
// Solo presentazione (come EipassStandardModules): nessun link, handler o richiesta, quindi da qui non puo'
// partire alcun quiz e nessuna voce porta a una pagina 404.

import type { UpcomingTopic } from "@/certifications/upcoming-topics";
import type { Lang } from "@/certifications/types";

export const UPCOMING_TOPICS_COPY: Record<Lang, { heading: string; intro: string; soon: string; button: string }> = {
  it: {
    heading: "Nuovi argomenti in arrivo",
    intro: "Il programma ufficiale comprende anche questi argomenti, a cui stiamo dedicando nuove domande. I quiz già pubblicati restano accessibili come sempre.",
    soon: "In preparazione",
    button: "Quiz non ancora disponibile",
  },
  en: {
    heading: "New topics on the way",
    intro: "The official exam guide also covers these topics, and we are writing new questions for them. The quizzes already published stay available as usual.",
    soon: "In preparation",
    button: "Quiz not available yet",
  },
  fr: {
    heading: "Nouveaux sujets à venir",
    intro: "Le programme officiel comprend aussi ces sujets, pour lesquels nous préparons de nouvelles questions. Les quiz déjà publiés restent accessibles comme d'habitude.",
    soon: "En préparation",
    button: "Quiz pas encore disponible",
  },
  es: {
    heading: "Nuevos temas en camino",
    intro: "El programa oficial incluye también estos temas, para los que estamos preparando nuevas preguntas. Los cuestionarios ya publicados siguen accesibles como siempre.",
    soon: "En preparación",
    button: "Cuestionario aún no disponible",
  },
};

export default function UpcomingTopics({ topics, lang }: { topics: ReadonlyArray<UpcomingTopic>; lang: Lang }) {
  if (topics.length === 0) return null;
  const t = UPCOMING_TOPICS_COPY[lang];
  return (
    <section
      aria-labelledby="upcoming-topics-heading"
      data-testid="upcoming-topics"
      className="col-span-full rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm"
    >
      <h2 id="upcoming-topics-heading" className="mb-1 text-lg font-semibold text-blue-800">
        {t.heading}
      </h2>
      <p className="mb-3 text-sm text-gray-700">{t.intro}</p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {topics.map((topic) => (
          <li
            key={topic.key}
            data-upcoming-topic={topic.key}
            className="flex min-w-0 flex-col justify-between rounded-lg border border-amber-200 bg-white p-3"
          >
            <div>
              <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                {t.soon}
              </span>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">{topic.title[lang]}</h3>
              <p className="mt-1 text-sm text-slate-600">{topic.summary[lang]}</p>
            </div>
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label={`${topic.title[lang]}: ${t.button}`}
              className="mt-3 min-h-11 w-full cursor-not-allowed rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              {t.button}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
