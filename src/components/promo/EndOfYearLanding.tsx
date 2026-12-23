"use client";
import Link from "next/link";
import { GUIDES_SLUG_BY_LANG, guidePath, mapsPath, seoPrefix, type Locale } from "@/lib/paths";
import { formatOpening } from "@/lib/promo-christmas";
import { EOY_COPY, formatDayAfter, formatMoney, formatSaleEnd, scoped, type SaleOffer } from "@/lib/promo-end-of-year";
import { useEndOfYearSale } from "@/lib/promo-end-of-year-client";
import { useTwa } from "@/hooks/useTwa";
import TwaNotice from "@/components/twa/TwaNotice";
import ChristmasCountdown from "./ChristmasCountdown";
import SalePriceTag from "./SalePriceTag";

function OfferList({ lang, title, note, offers, href, action }: { lang: Locale; title: string; note?: string; offers: SaleOffer[]; href: (o: SaleOffer) => string; action: string }) {
  if (!offers.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-black text-slate-950 dark:text-white">{title}</h2>
      {note ? <p className="mt-1 text-sm text-slate-700 dark:text-slate-300" data-testid="eoy-later">{note}</p> : null}
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {offers.map((o) => (
          <li key={o.slug}>
            <Link href={href(o)} data-testid={`eoy-offer-${o.type}`}
              className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 transition hover:border-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600">
              <span className="text-xs font-semibold text-slate-600">{o.certificationName}</span>
              <span className="mt-1 font-bold leading-snug">{o.title}</span>
              <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                <SalePriceTag lang={lang} sale={o} />
                <span className="text-sm font-bold text-indigo-700">{action}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function EndOfYearLanding({ lang }: { lang: Locale }) {
  const t = EOY_COPY[lang];
  const isTwa = useTwa();
  const sale = useEndOfYearSale(lang);
  const guidesHref = `${seoPrefix(lang)}/${GUIDES_SLUG_BY_LANG[lang]}`;
  if (isTwa) return <TwaNotice lang={lang} variant="section" />; // app Android: nessuna proposta di acquisto
  if (sale.phase === "loading") return <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-3xl bg-slate-200/60 dark:bg-slate-800" aria-hidden />;
  if (sale.phase === "disabled") return null; // kill switch: la pagina e' gia' 404 lato SSR
  if (sale.phase === "ended") {
    return (
      <main className="mx-auto max-w-2xl p-10 text-center" data-testid="eoy-ended">
        <h1 className="text-2xl font-black">{t.ended}</h1>
        <p className="mt-2">{t.endedText}</p>
        <Link href={guidesHref} className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-indigo-950 px-5 text-sm font-bold text-white dark:bg-amber-300 dark:text-indigo-950">{t.seeGuides}</Link>
      </main>
    );
  }
  const upcoming = sale.phase === "upcoming";
  // Errore, dati non validi o countdown a zero in attesa di conferma: nessun prezzo e mai "terminata" per sbaglio.
  if (sale.phase === "error" || (!upcoming && !sale.offers.length)) {
    return <p role="status" className="mx-auto max-w-2xl p-10 text-center text-lg" data-testid="eoy-unavailable">{t.unavailable}</p>;
  }
  const maps = sale.offers.filter((o) => o.type === "map");
  // Prezzo successivo, dichiarato come futuro e solo se uguale per tutte le raccolte.
  const later = new Set(maps.map((o) => (o.kind === "launch" ? formatMoney(o.laterAmountMinor, o.currency, lang) : "")));
  const only = later.size === 1 ? [...later][0] : "";
  const mapsNote = only ? `${t.launch}. ${t.later(formatDayAfter(sale.endsAt, lang), only)}.` : undefined;
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <section className="rounded-3xl bg-indigo-950 p-6 text-white sm:p-10">
        <p className="text-base font-bold text-amber-300">{t.name}</p>
        <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{upcoming ? t.upcoming : scoped(t.headline, sale.mapsIncluded, sale.percentOff)}</h1>
        <p className="mt-3 max-w-2xl text-indigo-100">
          {upcoming ? t.startsOn(formatOpening(sale.startsAt, lang)) : `${scoped(t.intro, sale.mapsIncluded, sale.percentOff)} ${t.until(formatSaleEnd(sale.endsAt, lang))}`}
        </p>
        <div className="mt-6" data-testid="eoy-landing-countdown">
          <ChristmasCountdown lang={lang} remainingMs={sale.remainingMs} label={upcoming ? "startsIn" : "endsIn"} />
        </div>
      </section>
      <OfferList lang={lang} title={t.guides} offers={sale.offers.filter((o) => o.type === "guide")} href={(o) => guidePath(lang, o.slug)} action={t.openGuide} />
      <OfferList lang={lang} title={t.maps} note={mapsNote} offers={maps} href={() => mapsPath(lang)} action={t.openMaps} />
      <section className="mt-8 text-sm text-slate-700 dark:text-slate-300">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.termsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">{t.terms.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </main>
  );
}
