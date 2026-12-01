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
  const link = "font-semibold underline underline-offset-2";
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
  // Un unico riquadro con testo continuo: stesse informazioni, meno altezza. Le classi stanno sul <p>: la regola
  // globale su `p` ignorerebbe quelle ereditate dal contenitore.
  return (
    <div data-withdrawal-notice={kind} className={`rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left ${className}`}>
      <p className="text-[11px] leading-4 text-slate-600 sm:text-xs sm:leading-[1.15rem]">
        <strong className="text-slate-800">{t.title}.</strong> {t.right[kind]} {t.difference[kind]} {links}
      </p>
    </div>
  );
}
