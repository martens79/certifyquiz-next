"use client";
import Link from "next/link";
import { NEWYEAR_PATH } from "@/lib/promo-newyear";

import { NY_RETURN_COPY } from "@/lib/promo-newyear-return";
import type { Locale } from "@/lib/paths";

/** Il cliente ha chiuso il Checkout: nessun addebito, nessun accesso modificato. Non scrive nulla sul server. */
export default function NewYearCancelled({ lang }: { lang: Locale }) {
  const t = NY_RETURN_COPY[lang];
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-center" data-testid="newyear-cancelled">
      <h1 className="text-3xl font-black">{t.cancelledTitle}</h1>
      <p role="status" className="mt-4 text-lg">{t.cancelledText}</p>
      <div className="mt-8 flex flex-col items-center gap-3">
        <Link href={NEWYEAR_PATH[lang]} className="inline-block rounded-xl bg-indigo-700 px-5 py-3 font-bold text-white">{t.retry}</Link>
        <Link href={lang === "en" ? "/" : `/${lang}`} className="inline-block rounded-xl border border-slate-400 px-5 py-3 font-bold">{t.home}</Link>
      </div>
    </main>
  );
}
