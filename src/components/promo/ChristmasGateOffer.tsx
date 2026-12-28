"use client";
import Link from "next/link";
import { usePromoCampaign } from "@/lib/promo-client";
import { CHRISTMAS_CAMPAIGN, COPY, christmasOfferHref, formatMoney } from "@/lib/promo-christmas";
import { trackEvent } from "@/lib/analytics";
import type { Locale } from "@/lib/paths";

type GateSource = "post_gate_quiz_limit" | "locked_wrong_explanation";

/** Non interrompe lo studio: compare solo dentro un paywall già mostrato dal server. */
export default function ChristmasGateOffer({ lang, slug, source }: { lang: Locale; slug?: string | null; source: GateSource }) {
  const { campaign } = usePromoCampaign();
  if (!campaign || campaign.durationDays !== 30 || typeof campaign.amountMinor !== "number" ||
      !Number.isFinite(campaign.amountMinor) || campaign.amountMinor <= 0 ||
      typeof campaign.currency !== "string" || !/^[A-Z]{3}$/i.test(campaign.currency)) return null;
  const t = COPY[lang];
  const price = formatMoney(campaign.amountMinor, campaign.currency, lang);
  return (
    <div data-testid="christmas-gate-offer" className="mt-3 rounded-xl border border-amber-300/70 bg-red-950 p-3 text-white">
      <p className="text-sm font-bold">{t.bannerTitle.replace("{price}", price)}</p>
      <p className="mt-1 text-xs text-white/90">{t.includes[0]}. {t.includes[1]}.</p>
      <p className="mt-1 text-xs text-white/90">{t.noRenew}</p>
      <Link href={christmasOfferHref(lang, slug)}
        onClick={() => trackEvent("promo_gate_click", { campaign: CHRISTMAS_CAMPAIGN, source, certification: slug, lang })}
        className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-white px-4 py-2 text-sm font-bold text-red-900 hover:bg-amber-50 focus-visible:ring-2 focus-visible:ring-amber-300">
        {t.cta}
      </Link>
    </div>
  );
}
