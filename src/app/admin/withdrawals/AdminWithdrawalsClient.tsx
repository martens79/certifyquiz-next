"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import {
  ADMIN_ERRORS,
  ADMIN_LEVEL,
  ADMIN_STATUS,
  ADMIN_TYPE,
  dueState,
  noteRequired,
  type AdminCounts,
  type AdminDetail,
  type AdminItem,
  type AdminStatus,
} from "@/lib/admin-withdrawals";

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Rome" }) : "—";
const TONE = { late: "bg-red-700 text-white", soon: "bg-amber-300 text-slate-900", ok: "bg-slate-200 text-slate-900", closed: "bg-slate-100 text-slate-500" };

async function call(path: string, body?: unknown) {
  const res = await apiFetch(`/admin/withdrawals${path}`, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => null) };
}

export function WithdrawalList({ items, selected, onOpen }: { items: AdminItem[]; selected: number | null; onOpen: (id: number) => void }) {
  if (!items.length) return <p className="mt-4 text-sm text-slate-600">Nessuna richiesta.</p>;
  return (
    <ul className="mt-4 space-y-2">
      {items.map((item) => {
        const due = dueState(item);
        return (
          <li key={item.id}>
            <button type="button" onClick={() => onOpen(item.id)} aria-current={selected === item.id ? "true" : undefined}
              className={`w-full rounded-xl border p-3 text-left text-sm ${selected === item.id ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white"}`}>
              <span className="flex flex-wrap items-center justify-between gap-2">
                <strong>{item.reference}</strong>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TONE[due.tone]}`}>{due.text}</span>
              </span>
              <span className="mt-1 block">{ADMIN_TYPE[item.contractType] || item.contractType} · {ADMIN_STATUS[item.status]}</span>
              <span className="block text-slate-600">{item.name} · {item.email}</span>
              <span className="block text-slate-500">Ricevuta il {when(item.submittedAt)} · rimborso entro {when(item.refundDueAt)}</span>
              {item.identity !== "account" ? <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">Identità non verificata</span> : null}
              {!item.receiptSentAt ? <span className="ml-1 mt-1 inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">Ricevuta non ancora inviata ({item.receiptAttempts})</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function WithdrawalDetail({
  detail, busy, message, onStatus, onResend,
}: {
  detail: AdminDetail;
  busy: boolean;
  message: string | null;
  onStatus: (to: AdminStatus, note: string, refundId: string) => void;
  onResend: () => void;
}) {
  const [to, setTo] = useState<AdminStatus | "">("");
  const [note, setNote] = useState("");
  const [refundId, setRefundId] = useState("");
  const needsNote = !!to && noteRequired(detail.status, to);
  const pre = "mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-xs";
  return (
    <section aria-label={`Richiesta ${detail.reference}`} className="rounded-2xl border border-slate-300 bg-white p-4 text-sm">
      <h3 className="text-lg font-black">{detail.reference}</h3>
      <p>{ADMIN_STATUS[detail.status]} · {ADMIN_TYPE[detail.contractType]} · lingua {detail.lang}</p>
      <p className="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-2">
        Il recesso è già stato esercitato con l&apos;invio: qui si gestisce solo il seguito. Niente rimborsi o disdette automatiche.
      </p>

      <h4 className="mt-3 font-bold">Dichiarazione</h4>
      <p className={pre}>{detail.statement}</p>

      <h4 className="mt-3 font-bold">Indicazione: {ADMIN_LEVEL[detail.assessment.level] || detail.assessment.level}</h4>
      <ul className="list-disc pl-5">{detail.assessment.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      <h4 className="mt-2 font-bold">Cosa fare</h4>
      <ol className="list-decimal pl-5">{detail.assessment.actions.map((a) => <li key={a}>{a}</li>)}</ol>

      <h4 className="mt-3 font-bold">Account {detail.identity === "account" ? "del richiedente" : "con la stessa email"}</h4>
      {detail.accounts?.length ? (
        <ul>{detail.accounts.map((a) => <li key={a.id}>#{a.id} · {a.username} · {a.email}</li>)}</ul>
      ) : <p>Nessun account trovato: verifica l&apos;identità scrivendo al richiedente.</p>}

      <details className="mt-3">
        <summary className="cursor-pointer font-bold">Dati del contratto e situazione attuale</summary>
        <p className={pre}>{`Al momento dell'invio:\n${JSON.stringify(detail.snapshot, null, 2)}\n\nOra:\n${JSON.stringify(detail.currentState, null, 2)}`}</p>
      </details>

      {detail.related.length ? (
        <p className="mt-3">Altre richieste dello stesso cliente: {detail.related.map((r) => `${r.reference} (${ADMIN_STATUS[r.status]})`).join(", ")}</p>
      ) : null}

      <h4 className="mt-4 font-bold">Ricevuta</h4>
      <p>Email: {detail.email} · inviata: {when(detail.receiptSentAt)} · tentativi: {detail.receiptAttempts}</p>
      <button type="button" onClick={onResend} disabled={busy} className="mt-1 min-h-[44px] rounded-lg border border-slate-300 px-3 font-bold disabled:opacity-50">
        Invia di nuovo la ricevuta
      </button>

      <form className="mt-4 grid gap-2 border-t pt-3" onSubmit={(e) => { e.preventDefault(); if (to) onStatus(to, note, refundId); }}>
        <label className="grid gap-1 font-bold">Nuovo stato
          <select value={to} onChange={(e) => setTo(e.target.value as AdminStatus)} className="rounded-lg border p-2 font-normal">
            <option value="">Seleziona…</option>
            {detail.allowedStatuses.map((s) => <option key={s} value={s}>{ADMIN_STATUS[s]}</option>)}
          </select>
        </label>
        {to === "refunded" ? (
          <label className="grid gap-1 font-bold">ID rimborso Stripe (facoltativo)
            <input value={refundId} onChange={(e) => setRefundId(e.target.value)} placeholder="re_…" className="rounded-lg border p-2 font-normal" />
          </label>
        ) : null}
        <label className="grid gap-1 font-bold">Nota {needsNote ? "(obbligatoria)" : "(facoltativa)"}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} required={needsNote} className="rounded-lg border p-2 font-normal" />
        </label>
        {to === "closed_no_refund" ? <p className="text-amber-800">Rispondi al consumatore spiegando il motivo: il pannello non invia messaggi.</p> : null}
        <button disabled={busy || !to || (needsNote && note.trim().length < 10)} className="min-h-[44px] rounded-lg bg-slate-900 px-4 font-bold text-white disabled:opacity-50">
          {busy ? "Salvataggio…" : "Salva stato"}
        </button>
      </form>
      {message ? <p role="alert" className="mt-2 font-bold text-red-700">{message}</p> : null}

      <h4 className="mt-4 font-bold">Registro</h4>
      <ul className="space-y-1">
        {detail.events.map((e) => (
          <li key={e.id} className="rounded bg-slate-50 p-2">
            <span className="font-semibold">{when(e.at)}</span> · {e.action}{e.to ? ` → ${ADMIN_STATUS[e.to as AdminStatus] || e.to}` : ""}
            {e.actorUserId ? ` · utente #${e.actorUserId}` : ""}
            {e.note ? <span className="block whitespace-pre-wrap text-slate-600">{e.note}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminWithdrawalsClient() {
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminItem[]>([]);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [detail, setDetail] = useState<AdminDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const r = await call(`?status=${status}&page=${page}`).catch(() => null);
    if (!r?.ok) return setError("Impossibile leggere le richieste (la migrazione è stata applicata?).");
    setItems(r.data.items);
    setCounts(r.data.counts);
  }, [status, page]);

  const open = useCallback(async (id: number) => {
    const r = await call(`/${id}`).catch(() => null);
    if (r?.ok) setDetail(r.data);
    else setError("Impossibile aprire la richiesta.");
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(path: string, body: unknown) {
    if (!detail) return;
    setBusy(true);
    setMessage(null);
    const r = await call(path, body).catch(() => null);
    if (!r?.ok) setMessage(ADMIN_ERRORS[r?.data?.error as string] || "Operazione non riuscita.");
    await Promise.all([open(detail.id), load()]);
    setBusy(false);
  }

  return (
    <div className="p-4 text-slate-900 md:p-6">
      <h2 className="text-2xl font-black">Recessi</h2>
      {counts ? (
        <p className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
          <span className="rounded-full bg-slate-200 px-3 py-1">Aperte: {counts.open}</span>
          <span className={`rounded-full px-3 py-1 ${counts.overdue ? "bg-red-700 text-white" : "bg-slate-200"}`}>Oltre il termine: {counts.overdue}</span>
          <span className={`rounded-full px-3 py-1 ${counts.receiptsPending ? "bg-amber-300" : "bg-slate-200"}`}>Ricevute da inviare: {counts.receiptsPending}</span>
          <span className="rounded-full bg-slate-200 px-3 py-1">Totali: {counts.total}</span>
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <label className="font-bold">Mostra{" "}
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); setDetail(null); }} className="rounded-lg border p-2 font-normal">
            <option value="open">Aperte (per scadenza)</option>
            <option value="all">Tutte</option>
            {Object.entries(ADMIN_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="button" onClick={load} className="min-h-[44px] rounded-lg border px-3 font-bold">Aggiorna</button>
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="min-h-[44px] rounded-lg border px-3 disabled:opacity-40">←</button>
        <span>Pagina {page}</span>
        <button type="button" onClick={() => setPage((p) => p + 1)} disabled={items.length < 50} className="min-h-[44px] rounded-lg border px-3 disabled:opacity-40">→</button>
      </div>
      {error ? <p role="alert" className="mt-3 font-bold text-red-700">{error}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <WithdrawalList items={items} selected={detail?.id ?? null} onOpen={(id) => { setMessage(null); open(id); }} />
        {detail ? (
          <div className="mt-4">
            <WithdrawalDetail
              key={`${detail.id}:${detail.version}`} detail={detail} busy={busy} message={message}
              onStatus={(to, note, refundId) => act(`/${detail.id}/status`, { status: to, note, version: detail.version, stripe_refund_id: refundId })}
              onResend={() => act(`/${detail.id}/resend-receipt`, {})}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
