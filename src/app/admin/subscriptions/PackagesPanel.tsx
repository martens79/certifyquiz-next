"use client";

import { useState } from "react";
import {
  ACCESS_LABELS, PAYMENT_STATUS_LABELS, buildQuery, formatDateTime, formatMoney, salesCsv, stripePaymentUrl,
  type Page, type PackageRow,
} from "@/lib/admin-sales";
import { downloadCsvText } from "@/lib/download-csv";
import { Anomalies, Badge, ErrorBox, Field, Pager, styles as s, useDebounced, useSales } from "./ui";

type Cert = { slug: string; name: string };

const STATUS_OPTIONS: [string, string][] = [
  ["sold", "Vendite effettive (pagati, rimborsati, contestati)"], ["paid", "Pagati"], ["refunded", "Rimborsati"],
  ["disputed", "Contestati"], ["failed", "Pagamenti falliti"], ["abandoned", "Checkout abbandonati/scaduti (non vendite)"], ["all", "Tutti"],
];

export default function PackagesPanel({ token, product, title }: { token: string; product: "dolphin-study" | "octopus-complete"; title: string }) {
  const [q, setQ] = useState("");
  const [cert, setCert] = useState("");
  const [status, setStatus] = useState("sold");
  const [access, setAccess] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [anomalies, setAnomalies] = useState(false);
  const [mode, setMode] = useState("live");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState("");
  const qDebounced = useDebounced(q);
  const filters = { product, q: qDebounced.trim(), cert, status, access, from, to, anomalies, mode };
  const list = useSales<Page<PackageRow>>(`/packages${buildQuery({ ...filters, page, pageSize: 25 })}`, token);
  const meta = useSales<{ certifications: Cert[] }>("/filters", token);
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  async function exportCsv(full: boolean) {
    setExporting(full ? "full" : "filtered");
    try {
      const params = full ? { product } : filters;
      const truncated = await salesCsv(`/packages.csv${buildQuery(params)}`, token, `certifyquiz-${product}${full ? "" : "-filtrato"}.csv`, downloadCsvText);
      if (truncated) window.alert("Export limitato a 10.000 righe: restringi i filtri per il resto.");
    } catch (e) { window.alert(e instanceof Error ? e.message : "Export non riuscito"); }
    finally { setExporting(""); }
  }

  const rows = list.data?.rows || [];
  return (
    <div className={s.wrap}>
      <div className={s.intro}>
        <div>
          <h2>{title}</h2>
          <p className={s.muted}>Acquisti una tantum per certificazione, dal più recente. Include gli ordini precedenti a questo pannello. Le anomalie sono solo segnalate, mai corrette.</p>
        </div>
      </div>
      <div className={s.toolbar}>
        <Field label="Email"><input className={s.input} type="search" value={q} placeholder="cerca email" onChange={(e) => set(setQ)(e.target.value)} /></Field>
        <Field label="Certificazione">
          <select className={s.select} value={cert} onChange={(e) => set(setCert)(e.target.value)}>
            <option value="">Tutte</option>
            {(meta.data?.certifications || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Stato pagamento">
          <select className={s.select} value={status} onChange={(e) => set(setStatus)(e.target.value)}>
            {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Stato accesso">
          <select className={s.select} value={access} onChange={(e) => set(setAccess)(e.target.value)}>
            <option value="all">Tutti</option>
            {Object.entries(ACCESS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Dal"><input className={s.input} type="date" value={from} onChange={(e) => set(setFrom)(e.target.value)} /></Field>
        <Field label="Al"><input className={s.input} type="date" value={to} onChange={(e) => set(setTo)(e.target.value)} /></Field>
        <Field label="Modalità">
          <select className={s.select} value={mode} onChange={(e) => set(setMode)(e.target.value)}>
            <option value="live">Reali</option><option value="test">Di prova</option><option value="all">Tutte</option>
          </select>
        </Field>
        <label className={s.check}><input type="checkbox" checked={anomalies} onChange={(e) => set(setAnomalies)(e.target.checked)} /> Solo anomalie</label>
        <button className={s.button} onClick={list.reload} disabled={list.loading}>{list.loading ? "Aggiorno…" : "Aggiorna"}</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(false)} disabled={!!exporting}>{exporting === "filtered" ? "Export…" : "CSV filtrato"}</button>
        <button className={s.buttonGreen} onClick={() => exportCsv(true)} disabled={!!exporting}>{exporting === "full" ? "Export…" : "CSV completo"}</button>
      </div>
      <ErrorBox error={list.error} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>Data</th><th>ID ordine</th><th>Email</th><th>Certificazione</th><th>Lingua</th><th className={s.num}>Pagato</th>
            <th>Pagamento</th><th>Accesso</th><th>Scadenza</th><th className={s.num}>Rimborso</th><th>Stripe</th><th>Anomalie</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const url = stripePaymentUrl(r.stripePaymentIntentId);
              return (
                <tr key={r.orderId} className={r.anomalies.some((a) => a !== "NO_VERIFIED_RECEIPT" && a !== "PARTIAL_REFUND") ? s.rowAnomaly : undefined}>
                  <td>{formatDateTime(r.paidAt || r.createdAt)}</td>
                  <td className={s.mono}>{r.orderId}{r.orderType === "upgrade" ? <> <Badge tone="info">upgrade</Badge></> : null}</td>
                  <td>{r.email || "—"}</td>
                  <td>{r.certName}</td>
                  <td>{r.lang?.toUpperCase() || "—"}</td>
                  <td className={s.num}>{formatMoney(r.amountMinor, r.currency)}</td>
                  <td><Badge tone={r.paymentStatus === "paid" ? "ok" : r.paymentStatus === "refunded" || r.paymentStatus === "disputed" ? "bad" : "warn"}>{PAYMENT_STATUS_LABELS[r.paymentStatus] || r.paymentStatus}</Badge></td>
                  <td><Badge tone={r.accessStatus === "active" ? "ok" : r.accessStatus === "upgraded" || r.accessStatus === "expired" ? "info" : "bad"}>{ACCESS_LABELS[r.accessStatus] || r.accessStatus}</Badge></td>
                  <td>{r.accessExpiresAt ? formatDateTime(r.accessExpiresAt) : r.accessStatus === "active" ? "Senza scadenza" : "—"}</td>
                  <td className={s.num}>{r.refundedMinor ? formatMoney(r.refundedMinor, r.currency) : "—"}</td>
                  <td className={s.mono}>{url ? <a href={url} target="_blank" rel="noreferrer noopener">{r.stripePaymentIntentId}</a> : "—"}</td>
                  <td style={{ whiteSpace: "normal", minWidth: 180 }}><Anomalies list={r.anomalies} /></td>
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
