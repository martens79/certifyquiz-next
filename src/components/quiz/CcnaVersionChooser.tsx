"use client";

import type { Locale } from "@/lib/quiz-types";
import { CCNA_VERSION_COPY, type CcnaBlueprint } from "@/lib/ccna-blueprint-version";

const VERSIONS: CcnaBlueprint[] = ["1.1", "2.0"];

/** Scelta esplicita prima dell'avvio: il timer parte solo dopo. Nessuna versione e' preselezionata. */
export default function CcnaVersionChooser({ lang, onChoose }: { lang: Locale; onChoose: (version: CcnaBlueprint) => void }) {
  const t = CCNA_VERSION_COPY[lang] ?? CCNA_VERSION_COPY.en;
  return (
    <section aria-labelledby="ccna-version-heading" className="mx-auto max-w-3xl px-4 py-6">
      <h2 id="ccna-version-heading" className="text-lg font-semibold text-slate-900">{t.heading}</h2>
      <p className="mt-1 text-sm text-slate-700">{t.intro}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {VERSIONS.map((version) => (
          <button
            key={version}
            type="button"
            onClick={() => onChoose(version)}
            className="min-h-[72px] rounded-xl border border-slate-300 bg-white p-4 text-left shadow-sm hover:border-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <span className="block font-semibold text-slate-900">{t.versions[version].label}</span>
            <span className="mt-1 block text-sm text-slate-700">{t.versions[version].when}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600">{t.same}</p>
    </section>
  );
}
