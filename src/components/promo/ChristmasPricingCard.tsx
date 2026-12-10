"use client";
import Link from "next/link";
import { usePromoCampaign } from "@/lib/promo-client";
import { COPY, CHRISTMAS_PATH, formatMoney } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";
import ChristmasCountdown from "./ChristmasCountdown";

export default function ChristmasPricingCard({ lang }: { lang: Locale }) {
  const { campaign, remainingMs } = usePromoCampaign();
  if (!campaign) return null;
  const t = COPY[lang];
  const price = formatMoney(campaign.amountMinor || 0, campaign.currency || "EUR", lang);
  return (
    <section data-testid="christmas-pricing-card" className="m-4 rounded-2xl bg-gradient-to-br from-red-700 to-emerald-900 p-5 text-white sm:mx-6 dark:from-red-900 dark:to-emerald-950">
      <h2 className="text-lg font-black">🎄 {t.pricingTitle} · {price}</h2>
      <p className="mt-1 text-sm text-red-50/90">{t.pricingText}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <ChristmasCountdown lang={lang} remainingMs={remainingMs} />
        <Link href={CHRISTMAS_PATH[lang]} className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-red-800">{t.cta}</Link>
      </div>
    </section>
  );
}
