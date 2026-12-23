"use client";
import { useEffect } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/paths";
import { useAuth } from "@/components/auth/AuthProvider";
import { useTwa } from "@/hooks/useTwa";
import { trackEventOnce } from "@/lib/analytics";
import { splitRemaining } from "@/lib/promo-christmas";
import { EOY_COPY, END_OF_YEAR_CAMPAIGN, END_OF_YEAR_PATH, formatSaleEnd, scoped } from "@/lib/promo-end-of-year";
import { useEndOfYearSale, type EndOfYearSale } from "@/lib/promo-end-of-year-client";

const pad = (n: number) => String(n).padStart(2, "0");

type StripProps = { lang: Locale; sale: EndOfYearSale; placement: "home" | "guides" | "maps"; className?: string };

/**
 * Striscia promozionale compatta (home, guide, mappe). Nulla se la campagna non e' attiva secondo il server, nell'app
 * Android (norme di pagamento di Google Play) e per chi ha gia' tutto con Premium. In home sta sotto il Christmas Pack.
 */
export function EndOfYearStrip(props: StripProps) {
  // Fuori campagna il componente non legge nemmeno la sessione: le pagine restano identiche a prima.
  return props.sale.phase === "active" && props.sale.offers.length > 0 ? <ActiveStrip {...props} /> : null;
}

function ActiveStrip({ lang, sale, placement, className = "" }: StripProps) {
  const { user } = useAuth();
  const isTwa = useTwa();
  const hasEverything = !!user && user.premium && !user.trial;
  const visible = !isTwa && !hasEverything;
  useEffect(() => {
    if (visible) trackEventOnce(`promo_banner_view:${END_OF_YEAR_CAMPAIGN}:${placement}`, "promo_banner_view", { campaign: END_OF_YEAR_CAMPAIGN, lang, placement });
  }, [visible, lang, placement]);
  if (!visible) return null;
  const t = EOY_COPY[lang];
  const p = splitRemaining(sale.remainingMs);
  return (
    <section aria-label={t.name} data-testid="eoy-banner"
      className={`flex flex-col gap-3 rounded-2xl bg-indigo-950 p-4 text-white sm:px-6 md:flex-row md:items-center md:justify-between ${className}`}>
      <div>
        <p className="text-sm font-bold text-amber-300">{t.name}</p>
        <h2 className="text-lg font-black leading-snug sm:text-xl">{scoped(t.headline, sale.mapsIncluded, sale.percentOff)}</h2>
        <p className="mt-0.5 text-sm text-indigo-100">{t.until(formatSaleEnd(sale.endsAt, lang))}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p role="timer" aria-live="off" data-testid="eoy-countdown" className="text-sm text-indigo-100">
          {t.endsIn}{" "}
          <span className="whitespace-nowrap text-base font-bold tabular-nums text-white">{p.days}{t.days} {pad(p.hours)}:{pad(p.minutes)}:{pad(p.seconds)}</span>
        </p>
        <Link href={END_OF_YEAR_PATH[lang]}
          onClick={() => trackEventOnce(`promo_banner_click:${END_OF_YEAR_CAMPAIGN}:${placement}`, "promo_banner_click", { campaign: END_OF_YEAR_CAMPAIGN, lang, placement })}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-amber-300 px-5 text-sm font-bold text-indigo-950 hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          {t.cta}
        </Link>
      </div>
    </section>
  );
}

/** Banner homepage. */
export default function EndOfYearBanner({ lang }: { lang: Locale }) {
  const sale = useEndOfYearSale(lang);
  return <EndOfYearStrip lang={lang} sale={sale} placement="home" className="mb-4 mt-2" />;
}
