"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useTwa } from "@/hooks/useTwa";
import { useNewYearOffer } from "@/lib/promo-newyear-client";
import { NY_COPY, NEWYEAR_PATH, NEWYEAR_CAMPAIGN, formatMoney } from "@/lib/promo-newyear";
import type { Locale } from "@/lib/paths";
import { trackEventOnce } from "@/lib/analytics";

/** Banner homepage: nessun rendering se il server non conferma l'offerta (kill switch spento, finestra chiusa, prezzi non verificati). */
export default function NewYearBanner({ lang }: { lang: Locale }) {
  const { offer, purchasable: onSale } = useNewYearOffer(lang);
  const isTwa = useTwa();
  const purchasable = onSale && !isTwa; // nell'app Android nessuna vendita (norme di pagamento di Google Play), come le altre promozioni
  useEffect(() => { if (purchasable) trackEventOnce("promo_banner_view:new-year-2027", "promo_banner_view", { campaign: NEWYEAR_CAMPAIGN, lang }); }, [purchasable, lang]);
  if (!purchasable || !offer || offer.amountMinor === undefined) return null;
  const t = NY_COPY[lang]; const price = formatMoney(offer.amountMinor, offer.currency || "EUR", lang);
  return (
    <section aria-label={t.name} data-testid="newyear-banner" className="relative isolate z-0 mx-auto mb-4 mt-6 max-w-6xl overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-5 text-white shadow-lg">
      <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-950">✨ {t.badge}</span>
          <h2 className="mt-2 text-xl font-black sm:text-2xl">{t.bannerTitle}</h2>
          <p className="mt-1 text-sm text-indigo-50/90">{t.bannerText.replace("{price}", price)}</p>
          <p className="mt-1 text-xs text-indigo-100/80">{offer.terms?.short}</p>
        </div>
        <Link href={NEWYEAR_PATH[lang]} onClick={() => trackEventOnce("promo_banner_click:new-year-2027", "promo_banner_click", { campaign: NEWYEAR_CAMPAIGN, lang })}
          className="inline-block rounded-xl bg-white px-5 py-3 text-center text-sm font-bold text-indigo-900 shadow hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">{t.cta}</Link>
      </div>
    </section>
  );
}
