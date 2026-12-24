"use client";

import type { Ref } from "react";
import type { Locale } from "@/lib/paths";
import { WITHDRAWAL_CONSENT_TEXTS, WITHDRAWAL_CONSENT_UI, withdrawalTermsHref } from "@/lib/withdrawal-consent";

/**
 * Casella obbligatoria per l'acquisto di un PDF: mai preselezionata, separata dall'accettazione di altri termini.
 * Il link alle condizioni sta fuori dall'etichetta, cosi' aprirlo non spunta la casella.
 */
export default function WithdrawalConsentCheckbox({
  lang,
  id,
  checked,
  onChange,
  invalid = false,
  inputRef,
}: {
  lang: Locale;
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  invalid?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const ui = WITHDRAWAL_CONSENT_UI[lang];
  const errorId = `${id}-error`;
  return (
    <div className={`rounded-xl border p-3 text-left ${invalid ? "border-red-400 bg-red-50" : "border-slate-200 bg-white"}`}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-600"
        />
        <span className="text-xs leading-5 text-slate-700">{WITHDRAWAL_CONSENT_TEXTS[lang]}</span>
      </label>
      <p className="mt-2 pl-8 text-xs leading-5 text-slate-500">
        {ui.guarantee}{" "}
        <a href={withdrawalTermsHref(lang)} target="_blank" rel="noopener" className="font-semibold underline">
          {ui.terms}
        </a>
      </p>
      {invalid ? (
        <p id={errorId} role="alert" className="mt-1 pl-8 text-xs font-semibold text-red-700">
          {ui.required}
        </p>
      ) : null}
    </div>
  );
}
