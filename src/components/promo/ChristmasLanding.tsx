"use client";
import { useChristmasLanding } from "@/lib/promo-client";
import { COPY, formatMoney, formatOpening } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";
import ChristmasCountdown from "./ChristmasCountdown";
import ChristmasCheckout from "./ChristmasCheckout";

export default function ChristmasLanding({ lang }: { lang: Locale }) {
  const t = COPY[lang];
  const { phase, remainingMs, startsAt, price: info } = useChristmasLanding();
  if (phase === "loading") return <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-3xl bg-slate-200/60 dark:bg-slate-800" aria-hidden />;
  // kill switch: nessun contenuto commerciale (la pagina e' gia' 404 lato SSR quando la campagna e' disattivata)
  if (phase === "disabled") return null;
  if (phase === "ended") return <p className="mx-auto max-w-2xl p-10 text-center text-lg" data-testid="christmas-ended">{t.ended}</p>;
  // errore API / dati commerciali non validi: NON e' "offerta terminata". Nessun acquisto; il hook ripolla da solo.
  if (phase === "error" || !info) return <p role="status" className="mx-auto max-w-2xl p-10 text-center text-lg" data-testid="christmas-unavailable">{t.unavailable}</p>;
  const upcoming = phase === "upcoming";
  const price = formatMoney(info.amountMinor, info.currency, lang);
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-700 via-red-800 to-emerald-900 p-6 text-white shadow-xl sm:p-10 dark:from-red-900 dark:via-red-950 dark:to-emerald-950">
        <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 select-none text-[10rem] leading-none opacity-10">❄</div>
        <span className="relative inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-900">🎄 {t.badge}</span>
        <h1 className="relative mt-3 text-3xl font-black leading-tight sm:text-4xl">{t.heroTitle}</h1>
        <p className="relative mt-3 max-w-2xl text-red-50/95">{t.heroText.replace("{price}", price)}</p>
        <div className="relative mt-6"><ChristmasCountdown lang={lang} remainingMs={remainingMs} label={upcoming ? "startsIn" : "endsIn"} />{upcoming && <p className="mt-3 text-sm font-semibold text-amber-200" data-testid="christmas-opens-on">{t.opensOn(formatOpening(startsAt, lang))}</p>}</div>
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
          <p className="text-4xl font-black" data-testid="christmas-price">{price}<span className="ml-2 text-base font-semibold opacity-70">· {info.durationDays} {t.d}</span></p>
          <div className="mb-4" />
          <ChristmasCheckout key={phase} lang={lang} source="christmas_landing" preview={upcoming} />
        </section>
      </div>
    </main>
  );
}
