"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/paths";
import { withLang } from "@/lib/i18n";
import { apiFetch } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  OTHER_CONTRACT,
  WITHDRAW_COPY,
  declarationFrom,
  errorKind,
  formatDateTime,
  isReceipt,
  mailtoHref,
  missingFields,
  type Contract,
  type Declaration,
  type FieldName,
  type Receipt,
} from "@/lib/withdrawal";
import { DeclarationStep, ReceiptStep, ReviewStep, type FormValues } from "./WithdrawalForm";

const EMPTY: FormValues = { choice: "", type: "", name: "", email: "", details: "", website: "" };
const LOADING_LIMIT_MS = 4000;

type Step =
  | { name: "form" }
  | { name: "review"; body: Declaration; statement: string; hash: string; key: string }
  | { name: "done"; receipt: Receipt };

/**
 * Con sessione attiva si usa apiFetch (rinnova il token); senza, una richiesta semplice: apiFetch blocca le scritture
 * dopo un logout esplicito, mentre il recesso deve restare possibile anche senza account.
 */
async function send(signedIn: boolean, path: string, init: RequestInit = {}) {
  const headers = { "Content-Type": "application/json" };
  const res = signedIn
    ? await apiFetch(path, { ...init, headers }, { redirectOnUnauthorized: false })
    : await fetch(`/api/backend${path}`, { ...init, headers, cache: "no-store" });
  return { status: res.status, body: await res.json().catch(() => null) };
}

export default function WithdrawalPage({ lang }: { lang: Locale }) {
  const t = WITHDRAW_COPY[lang];
  const { loading: authLoading, user } = useAuth();
  const [sessionLost, setSessionLost] = useState(false);
  const signedIn = !!user && !sessionLost;
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(false);
  // Il modulo non deve mai restare bloccato: se sessione o elenco tardano, dopo qualche secondo compare comunque.
  const [waitedEnough, setWaitedEnough] = useState(false);
  const [mine, setMine] = useState<Receipt[]>([]);
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [step, setStep] = useState<Step>({ name: "form" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; statement: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const timer = window.setTimeout(() => setWaitedEnough(true), LOADING_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const loadMine = useCallback(async () => {
    const r = await send(true, "/withdrawals/mine").catch(() => null);
    if (r?.status === 200 && Array.isArray(r.body?.items)) setMine(r.body.items);
  }, []);

  // Con un account si propongono i propri contratti; se l'elenco non arriva, resta il modulo descrittivo.
  useEffect(() => {
    if (authLoading || !signedIn) {
      // La richiesta precedente e' stata annullata: il suo "finito" non arrivera' piu'.
      setLoadingContracts(false);
      setContracts([]);
      setMine([]);
      return;
    }
    let cancelled = false;
    setLoadingContracts(true);
    send(true, `/withdrawals/contracts?lang=${lang}`)
      .then((r) => {
        if (cancelled) return;
        if (r.status === 401) return setSessionLost(true);
        if (r.status !== 200 || !Array.isArray(r.body?.contracts)) return;
        setContracts(r.body.contracts);
        setValues((v) => ({ ...v, email: v.email || r.body.email || "" }));
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingContracts(false); });
    loadMine();
    return () => { cancelled = true; };
  }, [authLoading, signedIn, lang, loadMine]);

  const goTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function fallbackStatement(body: Declaration) {
    const contract = contracts.find((c) => c.ref === body.contract_ref)?.label;
    return [t.title, contract || (body.contract_type && t.types[body.contract_type]), body.name, body.email, body.details]
      .filter(Boolean).join("\n");
  }

  function showError(status: number, body: unknown, statement: string) {
    const { kind, field } = errorKind(status, body);
    if (kind === "session") {
      setSessionLost(true);
      setValues((v) => ({ ...v, choice: "" }));
      setStep({ name: "form" });
    }
    if (kind === "changed" || kind === "contract" || kind === "fields" || kind === "links") setStep({ name: "form" });
    if (field && field in t.required) setErrors({ [field]: kind === "links" ? t.errors.links : t.required[field] });
    setMessage({ text: t.errors[kind], statement });
  }

  async function preview() {
    const hasContracts = contracts.length > 0;
    const missing = missingFields(values, hasContracts);
    setErrors(Object.fromEntries(missing.map((f) => [f, t.required[f]])));
    setMessage(null);
    if (missing.length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true'], input[name='w-choice']")?.focus());
      return;
    }
    const body = declarationFrom(lang, values, hasContracts);
    setBusy(true);
    try {
      const r = await send(signedIn, "/withdrawals/preview", { method: "POST", body: JSON.stringify(body) });
      if (r.status === 200 && typeof r.body?.statement === "string") {
        setStep({ name: "review", body, statement: r.body.statement, hash: r.body.statement_hash, key: crypto.randomUUID() });
        goTop();
      } else showError(r.status, r.body, fallbackStatement(body));
    } catch {
      showError(0, null, fallbackStatement(body));
    }
    setBusy(false);
  }

  async function confirm() {
    if (step.name !== "review" || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      // La stessa chiave per ogni tentativo di questa dichiarazione: un reinvio dopo un errore di rete non duplica.
      const r = await send(signedIn, "/withdrawals", {
        method: "POST",
        body: JSON.stringify({ ...step.body, idempotency_key: step.key, statement_hash: step.hash }),
      });
      if ((r.status === 200 || r.status === 201) && isReceipt(r.body)) {
        setStep({ name: "done", receipt: r.body });
        if (signedIn) loadMine();
        goTop();
      } else showError(r.status, r.body, step.statement);
    } catch {
      showError(0, null, step.statement);
    }
    setBusy(false);
  }

  function download(receipt: Receipt) {
    const url = URL.createObjectURL(new Blob([`${receipt.receipt.subject}\n\n${receipt.receipt.text}\n`], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${receipt.reference}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return (
    <div ref={top} className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-950 md:text-3xl">{t.title}</h1>
      <div className="mt-3 space-y-2 text-sm leading-6 text-slate-700 print:hidden">
        <p>{t.intro}</p>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
          {t.notCancel}{" "}
          <Link href={withLang(lang, "/profile")} className="font-bold underline">{t.manageRenewal}</Link>
        </p>
        <p>{t.when}</p>
        <p>{t.digital}</p>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        {message ? (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">{message.text}</p>
            {mounted ? (
              <a href={mailtoHref(lang, message.statement)} className="mt-1 inline-flex min-h-[44px] items-center font-bold underline">
                {t.fallbackCta}
              </a>
            ) : null}
          </div>
        ) : null}

        {(authLoading || loadingContracts) && !waitedEnough ? (
          <p role="status" className="text-sm text-slate-600">{t.loading}</p>
        ) : step.name === "form" ? (
          <DeclarationStep
            lang={lang} values={values} errors={errors} contracts={contracts} signedIn={signedIn} busy={busy}
            onChange={(patch) => {
              setValues((v) => ({ ...v, ...patch }));
              setErrors((e) => Object.fromEntries(Object.entries(e).filter(([field]) => !(field in patch))));
            }}
            onSubmit={preview}
          />
        ) : step.name === "review" ? (
          <ReviewStep lang={lang} statement={step.statement} busy={busy} onConfirm={confirm} onBack={() => setStep({ name: "form" })} />
        ) : (
          <ReceiptStep
            lang={lang} receipt={step.receipt} onDownload={() => download(step.receipt)} onPrint={() => window.print()}
            onAnother={() => { setValues((v) => ({ ...EMPTY, name: v.name, email: v.email, choice: contracts.length ? "" : OTHER_CONTRACT })); setStep({ name: "form" }); }}
          />
        )}
      </section>

      <p className="mt-4 text-sm text-slate-600 print:hidden">{t.fallback}</p>

      {mine.length ? (
        <section className="mt-6 print:hidden">
          <h2 className="text-lg font-extrabold text-slate-950">{t.mine}</h2>
          <ul className="mt-2 space-y-2">
            {mine.map((item) => (
              <li key={item.reference} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm">
                <span className="text-slate-800">
                  <strong>{item.reference}</strong> — {item.contract_label}
                  <span className="block text-slate-500">{formatDateTime(lang, item.submitted_at)} · {t.statuses[item.status || "received"]}</span>
                </span>
                <button type="button" onClick={() => download(item)} className="min-h-[44px] font-bold underline">{t.download}</button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
