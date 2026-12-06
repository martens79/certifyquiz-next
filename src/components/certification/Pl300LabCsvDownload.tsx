import type { Locale } from "@/lib/paths";
import { PL300_LAB_CSV_COPY, PL300_LAB_CSV_ZIP_PATH } from "@/lib/pl300-package";

/** Free, unauthenticated download of the five lab CSV files (static ZIP). Server component: no client JS, SSR-safe. */
export default function Pl300LabCsvDownload({ lang }: { lang: Locale }) {
  const t = PL300_LAB_CSV_COPY[lang];
  return (
    <section id="pl300-lab-csv" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950" aria-labelledby="pl300-lab-csv-title">
      <h2 id="pl300-lab-csv-title" className="text-base font-extrabold">{t.title}</h2>
      <p className="mt-1">{t.body}</p>
      <a
        href={PL300_LAB_CSV_ZIP_PATH}
        download
        data-testid="pl300-lab-csv-link"
        className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800"
      >
        {t.cta}
      </a>
    </section>
  );
}
