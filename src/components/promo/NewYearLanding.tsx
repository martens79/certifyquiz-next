"use client";
import { useNewYearOffer } from "@/lib/promo-newyear-client";
import { NY_COPY, formatMoney } from "@/lib/promo-newyear";
import type { Locale } from "@/lib/paths";
import NewYearOffer from "./NewYearOffer";
import { useTwa } from "@/hooks/useTwa";
import TwaNotice from "@/components/twa/TwaNotice";

export default function NewYearLanding({ lang }: { lang: Locale }) {
  const t = NY_COPY[lang];
  const { offer, loaded, purchasable } = useNewYearOffer(lang);
  const isTwa = useTwa();
  if (isTwa) return <TwaNotice lang={lang} variant="section" />; // app Android: nessuna proposta di acquisto
  if (!loaded) return <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-3xl bg-slate-200/60 dark:bg-slate-800" aria-hidden />;
  if (!offer || offer.state === "disabled") return <p className="mx-auto max-w-2xl p-10 text-center text-lg" data-testid="newyear-ended">{t.unavailable}</p>;
  const price = purchasable && offer.amountMinor !== undefined ? formatMoney(offer.amountMinor, offer.currency || "EUR", lang) : "";
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-6 text-white shadow-xl sm:p-10">
        <span className="relative inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-950">✨ {t.badge}</span>
        <h1 className="relative mt-3 text-3xl font-black leading-tight sm:text-4xl">{t.heroTitle}</h1>
        {purchasable && <p className="relative mt-3 max-w-2xl text-indigo-50/95">{t.heroText.replace("{price}", price)}</p>}
      </section>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <ul className="space-y-3">{t.includes.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="text-emerald-600">✓</span><span>{x}</span></li>)}</ul>
        </section>
        <section className="rounded-2xl border-2 border-indigo-700 bg-white p-5 text-slate-900 dark:border-indigo-400 dark:bg-slate-900 dark:text-slate-100">
          <NewYearOffer lang={lang} offer={offer} source="newyear_landing" />
        </section>
      </div>
    </main>
  );
}
