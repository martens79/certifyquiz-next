import type { Locale } from "@/lib/paths";
import { EOY_COPY, formatMoney, type SalePrice } from "@/lib/promo-end-of-year";

/**
 * Prezzo promozionale deciso dal server. Guide: prezzo precedente barrato + scontato + percentuale. Mappe: solo il prezzo
 * speciale di lancio, perche' non esiste un prezzo precedente. Le etichette nascoste servono ai lettori di schermo.
 */
export default function SalePriceTag({ lang, sale, compact = false, className = "" }: { lang: Locale; sale: SalePrice; compact?: boolean; className?: string }) {
  const t = EOY_COPY[lang];
  const price = <strong className="font-extrabold">{formatMoney(sale.amountMinor, sale.currency, lang)}</strong>;
  const box = `inline-flex flex-wrap items-baseline gap-x-2 text-indigo-950 ${compact ? "shrink-0 whitespace-nowrap rounded-full bg-indigo-50 px-3 py-1 text-xs" : "text-lg"} ${className}`;
  if (sale.kind === "launch") {
    return (
      <span data-testid="eoy-price" data-kind="launch" className={box}>
        {price}
        <span className={compact ? "font-medium" : "text-sm font-bold"}>{t.launch}</span>
      </span>
    );
  }
  return (
    <span data-testid="eoy-price" data-kind="discount" className={box}>
      <span className="sr-only">{t.was}: </span>
      <s className={`font-medium text-slate-600 ${compact ? "" : "text-base"}`}>{formatMoney(sale.listAmountMinor, sale.currency, lang)}</s>
      <span className="sr-only">{t.now}: </span>
      {price}
      {compact ? null : <span className="self-center rounded-md bg-amber-300 px-1.5 py-0.5 text-xs font-bold text-indigo-950">−{sale.percentOff}%</span>}
    </span>
  );
}
