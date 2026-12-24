"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import type { Locale } from "@/lib/paths";
import { withLang } from "@/lib/i18n";
import {
  CONFIRM_LABEL,
  CONTRACT_TYPES,
  OTHER_CONTRACT,
  WITHDRAW_COPY,
  WITHDRAW_PATH,
  formatDateTime,
  type Contract,
  type ContractType,
  type FieldName,
  type Receipt,
} from "@/lib/withdrawal";

export type FormValues = { choice: string; type: ContractType | ""; name: string; email: string; details: string; website: string };

const INPUT = "mt-1 w-full rounded-xl border px-3 py-3 text-base text-slate-900";
const PRIMARY = "inline-flex min-h-[48px] items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-base font-bold text-white hover:opacity-90 disabled:opacity-60";
const SECONDARY = "inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60";

const GROUP_OF: Record<ContractType, "premium" | "package" | "digital" | null> = {
  premium: "premium", package: "package", guide: "digital", map: "digital", other: null,
};

/** Primo passo: scelta o descrizione del contratto, nome ed email. Nessun motivo richiesto. */
export function DeclarationStep({
  lang, values, errors, contracts, signedIn, busy, onChange, onSubmit,
}: {
  lang: Locale;
  values: FormValues;
  errors: Partial<Record<FieldName, string>>;
  contracts: Contract[];
  signedIn: boolean;
  busy: boolean;
  onChange: (patch: Partial<FormValues>) => void;
  onSubmit: () => void;
}) {
  const t = WITHDRAW_COPY[lang];
  const hasContracts = contracts.length > 0;
  const described = !hasContracts || values.choice === OTHER_CONTRACT;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  const problem = (field: FieldName) =>
    errors[field] ? <p id={`w-${field}-error`} role="alert" className="mt-1 text-sm font-semibold text-red-700">{errors[field]}</p> : null;
  const aria = (field: FieldName) => ({
    "aria-invalid": !!errors[field],
    "aria-describedby": errors[field] ? `w-${field}-error` : undefined,
  });
  const border = (field: FieldName) => (errors[field] ? "border-red-500" : "border-slate-300");

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h2 className="text-lg font-extrabold text-slate-950">{t.step1}</h2>

      {!signedIn ? (
        <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
          {t.guestHint}{" "}
          <Link href={withLang(lang, `/login?redirect=${encodeURIComponent(WITHDRAW_PATH[lang])}`)} className="font-bold underline">
            {t.login}
          </Link>
        </p>
      ) : null}

      {hasContracts ? (
        <fieldset aria-describedby={errors.choice ? "w-choice-error" : undefined}>
          <legend className="text-sm font-bold text-slate-900">{t.choose}</legend>
          {(["premium", "package", "digital"] as const).map((group) => {
            const items = contracts.filter((c) => GROUP_OF[c.type] === group);
            if (!items.length) return null;
            return (
              <div key={group} className="mt-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.groups[group]}</p>
                {items.map((c) => (
                  <label key={c.ref} className="mt-2 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
                    <input type="radio" name="w-choice" value={c.ref} checked={values.choice === c.ref}
                      onChange={() => onChange({ choice: c.ref })} className="mt-1 h-5 w-5 shrink-0" />
                    <span className="text-sm text-slate-800">
                      {c.label}
                      {c.refunded ? <span className="ml-1 text-slate-500">({t.refunded})</span> : null}
                    </span>
                  </label>
                ))}
              </div>
            );
          })}
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
            <input type="radio" name="w-choice" value={OTHER_CONTRACT} checked={values.choice === OTHER_CONTRACT}
              onChange={() => onChange({ choice: OTHER_CONTRACT })} className="mt-1 h-5 w-5 shrink-0" />
            <span className="text-sm text-slate-800">{t.other}</span>
          </label>
          {problem("choice")}
        </fieldset>
      ) : null}

      {described ? (
        <div>
          <label htmlFor="w-type" className="text-sm font-bold text-slate-900">{t.typeLabel}</label>
          <select id="w-type" value={values.type} onChange={(e) => onChange({ type: e.target.value as ContractType })}
            required className={`${INPUT} ${border("type")} bg-white`} {...aria("type")}>
            <option value="">{t.typePlaceholder}</option>
            {CONTRACT_TYPES.map((type) => <option key={type} value={type}>{t.types[type]}</option>)}
          </select>
          {problem("type")}
        </div>
      ) : null}

      <div>
        <label htmlFor="w-details" className="text-sm font-bold text-slate-900">{described ? t.detailsLabel : t.notesLabel}</label>
        {described ? <p id="w-details-hint" className="text-sm text-slate-600">{t.detailsHint}</p> : null}
        <textarea id="w-details" value={values.details} maxLength={1000} rows={3} required={described}
          onChange={(e) => onChange({ details: e.target.value })} className={`${INPUT} ${border("details")}`} {...aria("details")} />
        {problem("details")}
      </div>

      <div>
        <label htmlFor="w-name" className="text-sm font-bold text-slate-900">{t.name}</label>
        <input id="w-name" type="text" autoComplete="name" maxLength={200} required value={values.name}
          onChange={(e) => onChange({ name: e.target.value })} className={`${INPUT} ${border("name")}`} {...aria("name")} />
        {problem("name")}
      </div>

      <div>
        <label htmlFor="w-email" className="text-sm font-bold text-slate-900">{t.email}</label>
        <input id="w-email" type="email" inputMode="email" autoComplete="email" maxLength={254} required value={values.email}
          onChange={(e) => onChange({ email: e.target.value })} className={`${INPUT} ${border("email")}`} {...aria("email")} />
        {problem("email")}
      </div>

      {/* Campo trappola per i programmi automatici: nascosto a persone e lettori di schermo. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
        value={values.website} onChange={(e) => onChange({ website: e.target.value })} />

      <button type="submit" disabled={busy} className={`${PRIMARY} w-full`}>{busy ? t.sending : t.next}</button>
    </form>
  );
}

/** Secondo passo: la dichiarazione esatta e il pulsante con l'etichetta di legge. */
export function ReviewStep({
  lang, statement, busy, onConfirm, onBack,
}: {
  lang: Locale;
  statement: string;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const t = WITHDRAW_COPY[lang];
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-950">{t.step2}</h2>
      <p className="text-sm text-slate-700">{t.review(CONFIRM_LABEL[lang])}</p>
      <p data-withdrawal-statement className="whitespace-pre-line break-words rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-900">
        {statement}
      </p>
      <button type="button" onClick={onConfirm} disabled={busy} className={`${PRIMARY} w-full`}>
        {busy ? t.sending : CONFIRM_LABEL[lang]}
      </button>
      <button type="button" onClick={onBack} disabled={busy} className={`${SECONDARY} w-full`}>{t.back}</button>
    </div>
  );
}

/** Esito: ricevuta con contenuto, data e ora, da conservare anche se l'email tarda. */
export function ReceiptStep({
  lang, receipt, onDownload, onPrint, onAnother,
}: {
  lang: Locale;
  receipt: Receipt;
  onDownload: () => void;
  onPrint: () => void;
  onAnother: () => void;
}) {
  const t = WITHDRAW_COPY[lang];
  return (
    <div role="status" className="space-y-4">
      <h2 className="text-xl font-extrabold text-emerald-800">✓ {t.done}</h2>
      {receipt.duplicate ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.duplicate}</p> : null}
      <p className="text-sm font-semibold text-slate-900">{t.doneText(receipt.reference, formatDateTime(lang, receipt.submitted_at))}</p>
      <p className="text-sm text-slate-700">{t.emailNote(receipt.confirmation_email)}</p>
      <p data-withdrawal-receipt className="whitespace-pre-line break-words rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-900">
        {receipt.receipt.text}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row print:hidden">
        <button type="button" onClick={onDownload} className={PRIMARY}>{t.download}</button>
        <button type="button" onClick={onPrint} className={SECONDARY}>{t.print}</button>
        <button type="button" onClick={onAnother} className={SECONDARY}>{t.another}</button>
      </div>
    </div>
  );
}
