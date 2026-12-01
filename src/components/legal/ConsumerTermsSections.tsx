// `React` serve esplicito: alcuni test compilano i componenti con la trasformazione JSX classica.
import * as React from "react";
import { digitalContentTerms } from "@/lib/legal/digital-content-terms";
import { withdrawalTerms } from "@/lib/legal/withdrawal-terms";
import type { Locale } from "@/lib/paths";
import { WITHDRAW_LABEL, WITHDRAW_PATH } from "@/lib/withdrawal";

/**
 * Sezioni dei termini rivolte ai consumatori. Il sito ha due versioni della pagina termini (la pagina TSX, usata in
 * inglese, e le pagine Markdown `/it/termini`, `/fr/conditions`, `/es/terminos`): entrambe mostrano queste sezioni,
 * cosi' i collegamenti dai pulsanti, dal footer e dalle email trovano lo stesso testo.
 * Componente server: indirizzo e partita IVA arrivano dall'ambiente e non si inventano.
 */
export default function ConsumerTermsSections({ lang }: { lang: Locale }) {
  const seller = {
    address: process.env.SELLER_POSTAL_ADDRESS?.trim(),
    vatId: process.env.SELLER_VAT_ID?.trim(),
  };
  const digital = digitalContentTerms(lang, seller);
  const withdrawal = withdrawalTerms(lang, seller);

  return (
    <>
      <section id="withdrawal" className="mt-6 scroll-mt-24">
        <h2 className="text-lg font-semibold">{withdrawal.title}</h2>
        <div className="mt-2 space-y-3 text-sm leading-6">
          {withdrawal.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p>
            <a className="font-semibold underline" href={WITHDRAW_PATH[lang]}>
              {WITHDRAW_LABEL[lang]}
            </a>
          </p>
          <h3 className="font-semibold">{withdrawal.formTitle}</h3>
          <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4">{withdrawal.form}</p>
        </div>
      </section>

      <section id="digital-content" className="mt-6 scroll-mt-24">
        <h2 className="text-lg font-semibold">{digital.title}</h2>
        <div className="mt-2 space-y-3 text-sm leading-6">
          <p>{digital.scope}</p>
          <p>{digital.sellerLine}</p>
          <p>{digital.delivery}</p>
          <h3 className="font-semibold">{digital.withdrawalTitle}</h3>
          {digital.withdrawal.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <h3 className="font-semibold">{digital.guaranteeTitle}</h3>
          <p>{digital.guarantee}</p>
          <h3 className="font-semibold">{digital.formTitle}</h3>
          <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4">{digital.form}</p>
        </div>
      </section>
    </>
  );
}
