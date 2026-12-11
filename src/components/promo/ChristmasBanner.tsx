"use client";
import Link from "next/link";
import { usePromoCampaign } from "@/lib/promo-client";
import { COPY, CHRISTMAS_PATH, formatMoney } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";
import { trackEventOnce } from "@/lib/analytics";
import ChristmasCountdown from "./ChristmasCountdown";
import { useEffect } from "react";

/** Banner homepage. Non rende nulla se la campagna non e' attiva secondo il server. */
export default function ChristmasBanner({ lang }: { lang: Locale }) {
  const { campaign, remainingMs } = usePromoCampaign();
  const active = !!campaign;
  useEffect(() => { if (active) trackEventOnce("promo_banner_view:christmas-2026", "promo_banner_view", { campaign: "christmas-2026", lang }); }, [active, lang]);
  if (!campaign) return null;
  const t = COPY[lang];
  const price = campaign.amountMinor ? formatMoney(campaign.amountMinor, campaign.currency || "EUR", lang) : "";
  return (
    <section aria-label={t.name} data-testid="christmas-banner"
      // isolate + z-0: il banner non puo' mai dipingere sopra o fuori dal proprio riquadro (menu incluso). Nessuna ombra colorata.
      className="relative isolate z-0 mx-auto mb-4 mt-6 max-w-6xl overflow-hidden rounded-2xl border border-amber-200/40 bg-gradient-to-br from-red-700 via-red-800 to-emerald-900 p-5 pt-6 text-white shadow-sm ring-1 ring-black/10 sm:p-7 sm:pt-8 dark:from-red-900 dark:via-red-950 dark:to-emerald-950">
      {/* filo di luci in alto, interno al riquadro */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#fcd34d_0_12%,#ef4444_12%_24%,#34d399_24%_36%,#fcd34d_36%_48%,#ef4444_48%_60%,#34d399_60%_72%,#fcd34d_72%_84%,#ef4444_84%_100%)] opacity-80" />
      {/* neve discreta: due livelli di punti, opacita' bassa, dentro l'overflow-hidden */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60"
        style={{ backgroundImage: "radial-gradient(circle at 20% 30%, rgba(255,255,255,.18) 0 1.5px, transparent 2.5px), radial-gradient(circle at 75% 65%, rgba(255,255,255,.14) 0 1.5px, transparent 2.5px)", backgroundSize: "56px 56px, 80px 80px" }} />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <span className="inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-900">🎄 {t.badge}</span>
          <h2 className="mt-2 text-xl font-black sm:text-2xl">{t.bannerTitle.replace("{price}", price)}</h2>
          <p className="mt-1 text-sm text-red-50/90">{t.bannerText}</p>
          <Link href={CHRISTMAS_PATH[lang]} onClick={() => trackEventOnce("promo_banner_click:christmas-2026", "promo_banner_click", { campaign: "christmas-2026", lang })}
            className="mt-4 inline-block rounded-xl bg-white px-5 py-3 text-sm font-bold text-red-800 shadow hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">{t.cta}</Link>
        </div>
        <ChristmasCountdown lang={lang} remainingMs={remainingMs} />
      </div>
    </section>
  );
}
