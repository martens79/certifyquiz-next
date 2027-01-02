"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiFetch, getToken } from "@/lib/auth";
import { formatDate, formatMoney, type NewYearStatus } from "@/lib/promo-newyear";
import { NEWYEAR_RETURN_PATH, NY_RETURN_COPY, viewFromStatus, type ReturnView } from "@/lib/promo-newyear-return";
import { loginPath } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";

const POLL_MS = 3000;
const MAX_POLLS = 20; // ~60 s, poi "verifica in corso": il webhook completera' l'attivazione senza altri pagamenti

/** Conferma acquisto: l'esito viene SOLO dal ledger server (webhook su pagamento verificato). Il parametro session_id dell'URL non concede nulla. */
export default function NewYearReturn({ lang }: { lang: Locale }) {
  const t = NY_RETURN_COPY[lang];
  const [view, setView] = useState<ReturnView>("checking"); // sempre uguale a server e client: l'effetto decide (nessun mismatch di idratazione)
  const [st, setSt] = useState<NewYearStatus | null>(null);
  const polls = useRef(0);
  useEffect(() => {
    if (!getToken()) { setView("signin"); return; }
    let alive = true; let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      polls.current += 1;
      let v: ReturnView = "checking"; let j: NewYearStatus | null = null;
      try {
        const r = await apiFetch(`/billing/newyear/status?lang=${lang}`, { cache: "no-store" }, { redirectOnUnauthorized: false });
        if (r.status === 401) { if (alive) setView("signin"); return; }
        j = r.ok ? ((await r.json()) as NewYearStatus) : null; v = viewFromStatus(j);
      } catch { /* rete: riprova */ }
      if (!alive) return;
      setSt(j);
      if (v === "checking" && polls.current >= MAX_POLLS) { setView("delayed"); return; }
      setView(v);
      if (v === "checking") timer = setTimeout(() => void tick(), POLL_MS);
    };
    void tick();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [lang]);

  const title = { checking: t.checkingTitle, confirmed: t.confirmedTitle, delayed: t.delayedTitle, refunded: t.refundedTitle, signin: t.signinTitle }[view];
  const text = { checking: t.checkingText, confirmed: t.confirmedText, delayed: t.delayedText, refunded: t.refundedText, signin: t.signinText }[view];
  const btn = "inline-block rounded-xl px-5 py-3 font-bold";
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-center" data-testid="newyear-return" data-view={view}>
      <h1 className="text-3xl font-black">{view === "confirmed" ? "✅ " : ""}{title}</h1>
      <p role="status" aria-live="polite" className="mt-4 text-lg">{text}</p>
      {view === "confirmed" && st?.accessEndsAt && (
        <section className="mx-auto mt-6 max-w-md rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-left text-slate-900 dark:border-indigo-900 dark:bg-indigo-950 dark:text-slate-100" data-testid="newyear-return-terms">
          <p>{t.accessUntil} <strong>{formatDate(st.accessEndsAt, lang)}</strong></p>
          {st.firstRenewalAt && st.renewalAmountMinor ? <p className="mt-1">{t.nextRenewal} <strong>{formatDate(st.firstRenewalAt, lang)}</strong> · {t.renewalOf} {formatMoney(st.renewalAmountMinor, "EUR", lang)}</p> : null}
          {!!st.residualSeconds && <p className="mt-2 text-sm">{t.noChargeWhileDays}</p>}
          {st.terms?.text && <p className="mt-2 text-sm opacity-90">{st.terms.text}</p>}
        </section>
      )}
      <div className="mt-8 flex flex-col items-center gap-3">
        {view === "signin" && <Link href={`${loginPath(lang)}?redirect=${encodeURIComponent(NEWYEAR_RETURN_PATH.confirmed[lang])}`} className={`${btn} bg-indigo-700 text-white`}>{t.signin}</Link>}
        {view === "confirmed" && <><Link href="/profile" className={`${btn} border border-slate-400`}>{t.manage}</Link><Link href="/quiz-home" className={`${btn} bg-indigo-700 text-white`}>{t.start}</Link></>}
        {(view === "delayed" || view === "refunded") && <Link href="/profile" className={`${btn} border border-slate-400`}>{t.manage}</Link>}
      </div>
    </main>
  );
}
