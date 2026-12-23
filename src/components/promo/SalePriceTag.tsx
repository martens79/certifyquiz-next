import type { Locale } from "@/lib/paths";
import { EOY_COPY, formatMoney, type SalePrice } from "@/lib/promo-end-of-year";

/** Prezzo di listino barrato + prezzo scontato, entrambi dal server. Le etichette nascoste servono ai lettori di schermo. */
export default function SalePriceTag({ lang, sale, compact = false, className = "" }: { lang: Locale; sale: SalePrice; compact?: boolean; className?: string }) {
  const t = EOY_COPY[lang];
  return (
    <span data-testid="eoy-price" className={`inline-flex shrink-0 flex-wrap items-baseline gap-x-2 whitespace-nowrap ${compact ? "rounded-full bg-indigo-50 px-3 py-1 text-xs" : "text-lg"} text-indigo-950 ${className}`}>
      <span className="sr-only">{t.was}: </span>
      <s className={`font-medium text-slate-600 ${compact ? "" : "text-base"}`}>{formatMoney(sale.listAmountMinor, sale.currency, lang)}</s>
      <span className="sr-only">{t.now}: </span>
      <strong className="font-extrabold">{formatMoney(sale.amountMinor, sale.currency, lang)}</strong>
      {compact ? null : <span className="self-center rounded-md bg-amber-300 px-1.5 py-0.5 text-xs font-bold text-indigo-950">−{sale.percentOff}%</span>}
    </span>
  );
}
