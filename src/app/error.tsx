"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ERROR_COPY, errorLocale } from "@/lib/error-copy";

/** Errore di una pagina: testo nella lingua dell'URL e possibilita' di riprovare, al posto del messaggio inglese predefinito. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = errorLocale(usePathname()?.split("/")[1]);
  const t = ERROR_COPY[lang];

  useEffect(() => {
    console.error("Page error", error.digest ?? error.name);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col justify-center px-4 py-16">
      <h1 className="text-3xl font-bold text-slate-900">{t.errorTitle}</h1>
      <p role="alert" className="mt-3 text-base text-slate-700">{t.errorBody}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800">
          {t.retry}
        </button>
        <a href={lang === "en" ? "/" : `/${lang}`} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-900 hover:border-slate-500">
          {t.home}
        </a>
      </div>
    </main>
  );
}
