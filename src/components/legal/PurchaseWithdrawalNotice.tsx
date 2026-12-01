// `React` serve esplicito: alcuni test compilano i componenti con la trasformazione JSX classica.
import * as React from "react";
import type { Locale } from "@/lib/paths";
import { PURCHASE_NOTICE, withdrawalTermsAnchor, type PurchaseKind } from "@/lib/legal/purchase-withdrawal-notice";
import { WITHDRAW_LABEL, WITHDRAW_PATH } from "@/lib/withdrawal";

/**
 * Informativa sul recesso da mostrare accanto a un pulsante di acquisto. I collegamenti si aprono in una nuova scheda
 * per non interrompere la scelta in corso. `compact` e' la riga della barra fissa su mobile.
 */
export default function PurchaseWithdrawalNotice({
  lang,
  kind,
  compact = false,
  className = "",
}: {
  lang: Locale;
  kind: PurchaseKind;
  compact?: boolean;
  className?: string;
}) {
  const t = PURCHASE_NOTICE[lang];
  const link = "font-semibold text-blue-800! underline underline-offset-2 hover:text-blue-950!";
  const links = (
    <>
      <a href={WITHDRAW_PATH[lang]} target="_blank" rel="noopener" className={link}>
        {WITHDRAW_LABEL[lang]}
      </a>
      {" · "}
      <a href={withdrawalTermsAnchor(lang)} target="_blank" rel="noopener" className={link}>
        {t.terms}
      </a>
    </>
  );
  if (compact) {
    return (
      <p data-withdrawal-notice={kind} className={`text-[11px] leading-4 text-gray-700 ${className}`}>
        {t.compact[kind]} {links}
      </p>
    );
  }
  // Accordion chiuso di default: riga breve sempre visibile, testo completo e collegamenti all'apertura. <details>
  // e' nativo (tastiera, lettori di schermo, nessun JavaScript) e il testo resta nell'HTML anche da chiuso.
  // Colori espliciti: la scheda e' sempre chiara, mentre in modalita' scura la regola globale su `a` e il testo del
  // body sarebbero illeggibili su sfondo bianco.
  return (
    <div data-withdrawal-notice={kind} className={`rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-slate-700 ${className}`}>
      <p className="text-[13px] leading-5">{t.compact[kind]}</p>
      <details className="group mt-0.5">
        <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 rounded text-[13px] font-semibold leading-5 text-blue-800 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 [&::-webkit-details-marker]:hidden">
          <span>{t.summary}</span>
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none">
            <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="mt-1 border-t border-slate-200 pt-2">
          <p className="text-[13px] leading-5">
            <strong className="text-slate-900">{t.title}.</strong> {t.right[kind]} {t.difference[kind]}
          </p>
          <p className="mt-2 text-[13px] leading-5">{links}</p>
        </div>
      </details>
    </div>
  );
}
