"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { NY_COPY, formatDate, formatMoney, type NewYearStatus } from "@/lib/promo-newyear";
import type { Locale } from "@/lib/paths";

/** Stato dell'offerta nel profilo: accesso incluso, primo rinnovo ordinario, disdetta interna e Portale dedicato. Nessun dato = nessun rendering. */
export default function NewYearProfileStatus({ lang }: { lang: Locale }) {
  const t = NY_COPY[lang];
  const [st, setSt] = useState<NewYearStatus | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => apiFetch(`/billing/newyear/status?lang=${lang}`, { cache: "no-store" }, { redirectOnUnauthorized: false }).then((r) => (r.ok ? r.json() : null)).then((j) => setSt(j && j.enrolled ? j : null)).catch(() => setSt(null));
  useEffect(() => { void load(); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!st || st.entitlementState === "none" || !st.accessEndsAt) return null;
  async function cancel() {
    if (busy || !window.confirm(t.cancelConfirm)) return;
    setBusy(true); setMsg(t.cancelWorking);
    try {
      const r = await apiFetch("/billing/newyear/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: true }) }, { redirectOnUnauthorized: false });
      setMsg(r.ok ? t.cancelDone : t.errors.GENERIC); if (r.ok) await load();
    } catch { setMsg(t.errors.GENERIC); } finally { setBusy(false); }
  }
  async function portal() {
    try {
      const r = await apiFetch("/billing/newyear/portal", { method: "POST" }, { redirectOnUnauthorized: false });
      const j = await r.json().catch(() => ({}));
      if (r.ok && typeof j.url === "string" && /^https:\/\/billing\.stripe\.com\//.test(j.url)) window.location.assign(j.url); else setMsg(t.errors.GENERIC);
    } catch { setMsg(t.errors.GENERIC); }
  }
  return (
    <section data-testid="newyear-profile" className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-slate-900 dark:border-indigo-900 dark:bg-indigo-950 dark:text-slate-100">
      <h3 className="font-black">✨ {t.profileTitle}</h3>
      <p className="mt-1 text-sm">{t.accessUntil} <strong>{formatDate(st.accessEndsAt, lang)}</strong></p>
      {st.cancelDone ? <p className="text-sm font-medium">{t.noRenewalLeft}</p>
        : st.firstRenewalAt && st.renewalAmountMinor ? <p className="text-sm">{t.nextRenewal} <strong>{formatDate(st.firstRenewalAt, lang)}</strong> · {formatMoney(st.renewalAmountMinor, "EUR", lang)}</p> : null}
      {!!st.residualSeconds && <p className="text-xs opacity-80">{t.christmasNote}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {!st.cancelDone && <button type="button" disabled={busy} onClick={() => void cancel()} className="rounded-lg border border-slate-400 px-3 py-2 text-sm font-semibold hover:bg-white/60 disabled:opacity-60">{t.cancelCta}</button>}
        <button type="button" onClick={() => void portal()} className="rounded-lg border border-slate-400 px-3 py-2 text-sm font-semibold hover:bg-white/60">{t.portalCta}</button>
      </div>
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </section>
  );
}
