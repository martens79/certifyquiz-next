"use client";

import { useState } from "react";
import {
  CATEGORY_LABELS, buildQuery, formatDateTime, formatMoney, salesCsv, stripePaymentUrl,
  type Page, type TransactionRow,
} from "@/lib/admin-sales";
import { downloadCsvText } from "@/lib/download-csv";
import { Badge, ErrorBox, Field, Pager, styles as s, useDebounced, useSales } from "./ui";

export default function TransactionsPanel({ token }: { token: string }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [event, setEvent] = useState("all");
  const [cert, setCert] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const qDebounced = useDebounced(q);
  const filters = { q: qDebounced.trim(), category, event, cert, from, to };
  const list = useSales<Page<TransactionRow>>(`/transactions${buildQuery({ ...filters, page, pageSize: 50 })}`, token);
  const meta = useSales<{ certifications: { slug: string; name: string }[] }>("/filters", token);
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  async function exportCsv(full: boolean) {
    try {
      const truncated = await salesCsv(`/transactions.csv${buildQuery(full ? {} : filters)}`, token, `certifyquiz-transazioni${full ? "" : "-filtrato"}.csv`, downloadCsvText);
      if (truncated) window.alert("Export limitato a 10.000 righe.");
    } catch (e) { window.alert(e instanceof Error ? e.message : "Export non riuscito"); }
  }

  const rows = list.data?.rows || [];
  return (
    <div className={s.wrap}>
      <div className={s.intro}>
        <div>
          <h2>Storico transazioni</h2>
          <p className={s.muted}>Ogni pagamento verificato e ogni rimborso (anche parziale), in modalità reale. I checkout non completati non compaiono.</p>
        </div>
      </div>
      <div className={s.toolbar}>
        <Field label="Email"><input className={s.input} type="search" value={q} placeholder="cerca email" onChange={(e) => set(setQ)(e.target.value)} /></Field>
        <Field label="Prodotto">
          <select className={s.select} value={category} onChange={(e) => set(setCategory)(e.target.value)}>
            <option value="all">Tutti</option>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Tipo">
          <select className={s.select} value={event} onChange={(e) => set(setEvent)(e.target.value)}>
            <option value="all">Pagamenti e rimborsi</option><option value="purchase_completed">Solo pagamenti</option><option value="refund">Solo rimborsi</option>
          </select>
        </Field>
        <Field label="Certificazione">
          <select className={s.select} value={cert} onChange={(e) => set(setCert)(e.target.value)}>
            <option value="">Tutte</option>
            {(meta.data?.certifications || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Dal"><input className={s.input} type="date" value={from} onChange={(e) => set(setFrom)(e.target.value)} /></Field>
        <Field label="Al"><input className={s.input} type="date" value={to} onChange={(e) => set(setTo)(e.target.value)} /></Field>
        <button className={s.button} onClick={list.reload} disabled={list.loading}>{list.loading ? "Aggiorno…" : "Aggiorna"}</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(false)}>CSV filtrato</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(true)}>CSV completo</button>
      </div>
      <ErrorBox error={list.error} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>Data</th><th>Tipo</th><th>Prodotto</th><th>Email</th><th>Certificazione</th>
            <th className={s.num}>Importo</th><th>Ordine</th><th>Riferimento Stripe</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const ref = r.type === "refund" ? r.originalReference : r.stripeReference;
              const url = stripePaymentUrl(ref);
              return (
                <tr key={r.id}>
                  <td>{formatDateTime(r.occurredAt)}</td>
                  <td><Badge tone={r.type === "refund" ? "bad" : "ok"}>{r.type === "refund" ? "Rimborso" : "Pagamento"}</Badge>{r.trialConverted ? <Badge tone="info">da trial</Badge> : null}</td>
                  <td>{CATEGORY_LABELS[r.category] || r.category}{r.recurring ? <> <Badge>ricorrente</Badge></> : null}</td>
                  <td>{r.email || "—"}</td>
                  <td>{r.certName || r.certSlug || "—"}</td>
                  <td className={s.num} style={{ color: r.signedAmountMinor < 0 ? "#991b1b" : undefined }}>{formatMoney(r.signedAmountMinor, r.currency)}</td>
                  <td className={s.mono}>{r.orderId || "—"}</td>
                  <td className={s.mono}>{url ? <a href={url} target="_blank" rel="noreferrer noopener">{r.stripeReference}</a> : r.stripeReference}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.loading && rows.length === 0 ? <div className={s.empty}>Nessuna transazione con questi filtri.</div> : null}
      </div>
      {list.data ? <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} /> : null}
    </div>
  );
}
