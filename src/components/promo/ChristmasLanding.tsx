"use client";
import { usePromoCampaign } from "@/lib/promo-client";
import { COPY, formatMoney } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";
import ChristmasCountdown from "./ChristmasCountdown";
import ChristmasCheckout from "./ChristmasCheckout";

export default function ChristmasLanding({ lang }: { lang: Locale }) {
  const t = COPY[lang];
  const { campaign, loaded, remainingMs } = usePromoCampaign();
  if (!loaded) return <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-3xl bg-slate-200/60 dark:bg-slate-800" aria-hidden />;
  if (!campaign) return <p className="mx-auto max-w-2xl p-10 text-center text-lg" data-testid="christmas-ended">{t.ended}</p>;
  const price = formatMoney(campaign.amountMinor || 0, campaign.currency || "EUR", lang);
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-700 via-red-800 to-emerald-900 p-6 text-white shadow-xl sm:p-10 dark:from-red-900 dark:via-red-950 dark:to-emerald-950">
        <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 select-none text-[10rem] leading-none opacity-10">❄</div>
        <span className="relative inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-900">🎄 {t.badge}</span>
        <h1 className="relative mt-3 text-3xl font-black leading-tight sm:text-4xl">{t.heroTitle}</h1>
        <p className="relative mt-3 max-w-2xl text-red-50/95">{t.heroText.replace("{price}", price)}</p>
        <div className="relative mt-6"><ChristmasCountdown lang={lang} remainingMs={remainingMs} /></div>
        <p className="relative mt-4 text-sm text-red-100/90">{t.soldWindow}</p>
      </section>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <ul className="space-y-3">
            {t.includes.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="text-emerald-600">✓</span><span>{x}</span></li>)}
          </ul>
          <p className="mt-4 text-sm opacity-80">{t.scope}</p>
        </section>
        <section className="rounded-2xl border-2 border-red-700 bg-white p-5 text-slate-900 dark:border-red-500 dark:bg-slate-900 dark:text-slate-100">
          <p className="text-4xl font-black">{price}</p>
          <div className="mb-4" />
          <ChristmasCheckout lang={lang} source="christmas_landing" />
        </section>
      </div>
    </main>
  );
}
