"use client";

import { useState } from "react";
import { buildQuery, formatDateTime, formatMoney, salesCsv, stripePaymentUrl, type Page, type SingleRow } from "@/lib/admin-sales";
import { downloadCsvText } from "@/lib/download-csv";
import { Anomalies, Badge, ErrorBox, Field, Pager, styles as s, useDebounced, useSales } from "./ui";

export default function SinglesPanel({ token }: { token: string }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [cert, setCert] = useState("");
  const [status, setStatus] = useState("sold");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const qDebounced = useDebounced(q);
  const filters = { q: qDebounced.trim(), kind, cert, status, from, to };
  const list = useSales<Page<SingleRow> & { mapsTable?: boolean }>(`/singles${buildQuery({ ...filters, page, pageSize: 25 })}`, token);
  const meta = useSales<{ certifications: { slug: string; name: string }[] }>("/filters", token);
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  async function exportCsv(full: boolean) {
    try {
      const truncated = await salesCsv(`/singles.csv${buildQuery(full ? {} : filters)}`, token, `certifyquiz-guide-mappe${full ? "" : "-filtrato"}.csv`, downloadCsvText);
      if (truncated) window.alert("Export limitato a 10.000 righe.");
    } catch (e) { window.alert(e instanceof Error ? e.message : "Export non riuscito"); }
  }

  const rows = list.data?.rows || [];
  return (
    <div className={s.wrap}>
      <div className={s.intro}>
        <div>
          <h2>Acquisti singoli di guide e mappe</h2>
          <p className={s.muted}>Guide PDF (storico completo) e mappe PDF pagate in modalità reale, dal più recente.</p>
        </div>
      </div>
      <div className={s.toolbar}>
        <Field label="Email"><input className={s.input} type="search" value={q} placeholder="cerca email" onChange={(e) => set(setQ)(e.target.value)} /></Field>
        <Field label="Prodotto">
          <select className={s.select} value={kind} onChange={(e) => set(setKind)(e.target.value)}>
            <option value="all">Guide e mappe</option><option value="guide">Solo guide</option><option value="map">Solo mappe</option>
          </select>
        </Field>
        <Field label="Certificazione">
          <select className={s.select} value={cert} onChange={(e) => set(setCert)(e.target.value)}>
            <option value="">Tutte</option>
            {(meta.data?.certifications || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Stato">
          <select className={s.select} value={status} onChange={(e) => set(setStatus)(e.target.value)}>
            <option value="sold">Tutti i venduti</option><option value="refunded">Con rimborso</option>
          </select>
        </Field>
        <Field label="Dal"><input className={s.input} type="date" value={from} onChange={(e) => set(setFrom)(e.target.value)} /></Field>
        <Field label="Al"><input className={s.input} type="date" value={to} onChange={(e) => set(setTo)(e.target.value)} /></Field>
        <button className={s.button} onClick={list.reload} disabled={list.loading}>{list.loading ? "Aggiorno…" : "Aggiorna"}</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(false)}>CSV filtrato</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(true)}>CSV completo</button>
      </div>
      <ErrorBox error={list.error} />
      {list.data && list.data.mapsTable === false ? <p className={s.note}>La tabella degli acquisti mappe non è presente nel database: sono elencate solo le guide.</p> : null}
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>Data</th><th>Tipo</th><th>Prodotto</th><th>Email</th><th>Certificazione</th><th>Lingua</th>
            <th className={s.num}>Pagato</th><th className={s.num}>Rimborso</th><th>Stripe</th><th>Anomalie</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const url = stripePaymentUrl(r.stripePaymentIntentId);
              return (
                <tr key={`${r.kind}-${r.purchaseId}`}>
                  <td>{formatDateTime(r.purchasedAt)}</td>
                  <td><Badge tone="info">{r.kind === "guide" ? "Guida" : "Mappa"}</Badge></td>
                  <td>{r.item || "—"}</td>
                  <td>{r.email || "—"}</td>
                  <td>{r.certName || "—"}</td>
                  <td>{r.lang?.toUpperCase() || "—"}</td>
                  <td className={s.num}>{formatMoney(r.amountMinor, r.currency)}</td>
                  <td className={s.num}>{r.refundedMinor ? formatMoney(r.refundedMinor, r.currency) : "—"}</td>
                  <td className={s.mono}>{url ? <a href={url} target="_blank" rel="noreferrer noopener">{r.stripePaymentIntentId}</a> : "—"}</td>
                  <td style={{ whiteSpace: "normal", minWidth: 160 }}><Anomalies list={r.anomalies} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.loading && rows.length === 0 ? <div className={s.empty}>Nessun acquisto con questi filtri.</div> : null}
      </div>
      {list.data ? <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} /> : null}
    </div>
  );
}
