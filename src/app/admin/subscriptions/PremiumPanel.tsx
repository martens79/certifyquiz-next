"use client";

import { useMemo, useState } from "react";
import {
  SUB_STATUS_LABELS, formatDate, formatDateTime, formatInterval, formatMoney, formatMoneyList, minorToDecimal,
  stripeSubscriptionUrl, toCsv, type SubscriptionRow, type SubscriptionsResponse,
} from "@/lib/admin-sales";
import { downloadCsvText } from "@/lib/download-csv";
import { Anomalies, Badge, ErrorBox, Field, Kpi, Pager, styles as s, useSales } from "./ui";

const PAGE = 25;
const TONE: Record<string, "ok" | "info" | "warn" | "bad"> = { active: "ok", trialing: "info", past_due: "warn", unpaid: "bad", canceled: "bad" };

const CSV_COLUMNS = [
  { label: "ID abbonamento", value: (r: SubscriptionRow) => r.id },
  { label: "Email", value: (r: SubscriptionRow) => r.email },
  { label: "Stato", value: (r: SubscriptionRow) => r.status },
  { label: "Piano", value: (r: SubscriptionRow) => r.plan },
  { label: "Intervallo", value: (r: SubscriptionRow) => formatInterval(r.interval, r.intervalCount) },
  { label: "Quantita", value: (r: SubscriptionRow) => r.quantity },
  { label: "Importo per periodo", value: (r: SubscriptionRow) => minorToDecimal(r.periodAmountMinor) },
  { label: "MRR normalizzato", value: (r: SubscriptionRow) => minorToDecimal(r.mrrMinor) },
  { label: "Valuta", value: (r: SubscriptionRow) => r.currency },
  { label: "Sconto", value: (r: SubscriptionRow) => r.discount },
  { label: "Disdetta a fine periodo", value: (r: SubscriptionRow) => (r.cancelAtPeriodEnd ? "si" : "no") },
  { label: "Fine trial", value: (r: SubscriptionRow) => r.trialEnd },
  { label: "Fine periodo", value: (r: SubscriptionRow) => r.currentPeriodEnd },
  { label: "Creato", value: (r: SubscriptionRow) => r.createdAt },
  { label: "Cancellato", value: (r: SubscriptionRow) => r.canceledAt },
  { label: "Utente DB", value: (r: SubscriptionRow) => r.dbUserId },
  { label: "Anomalie", value: (r: SubscriptionRow) => r.anomalies.join(" ") },
];

export default function PremiumPanel({ token }: { token: string }) {
  const res = useSales<SubscriptionsResponse>("/subscriptions", token);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [onlyAnomalies, setOnlyAnomalies] = useState(false);
  const [page, setPage] = useState(1);
  const all = useMemo(() => res.data?.subscriptions || [], [res.data]);
  const filtered = useMemo(() => all.filter((r) =>
    (status === "all" || r.status === status) &&
    (!q.trim() || (r.email || "").toLowerCase().includes(q.trim().toLowerCase())) &&
    (!onlyAnomalies || r.anomalies.length > 0)), [all, status, q, onlyAnomalies]);
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };
  const c = res.data?.counts;

  return (
    <div className={s.wrap}>
      <div className={s.intro}>
        <div>
          <h2>Abbonamenti Premium</h2>
          <p className={s.muted}>Dati letti da Stripe in un&apos;unica lista paginata.{res.data ? ` Aggiornato ${formatDateTime(res.data.generatedAt)}.` : ""}</p>
        </div>
      </div>
      <ErrorBox error={res.error} />
      <div className={s.kpiGrid}>
        <Kpi strong label="MRR reale" value={res.data ? formatMoneyList(res.data.mrr) : "—"} sub="Solo abbonamenti attivi, normalizzati al mese" />
        <Kpi label="Attivi" value={c?.active ?? "—"} sub={c ? `${c.cancel_at_period_end} in disdetta` : undefined} />
        <Kpi label="In prova" value={c?.trialing ?? "—"} sub={res.data ? `Potenziale ${formatMoneyList(res.data.trialMrr)}` : undefined} />
        <Kpi label="Pagamento non riuscito" value={c ? c.past_due + c.unpaid : "—"} sub={res.data ? `A rischio ${formatMoneyList(res.data.atRiskMrr)}` : undefined} />
        <Kpi label="Cancellati" value={c?.canceled ?? "—"} />
      </div>
      {res.data?.truncated ? <p className={s.note}>Elenco troncato a 5.000 abbonamenti.</p> : null}
      <div className={s.toolbar}>
        <Field label="Email"><input className={s.input} type="search" value={q} placeholder="cerca email" onChange={(e) => set(setQ)(e.target.value)} /></Field>
        <Field label="Stato">
          <select className={s.select} value={status} onChange={(e) => set(setStatus)(e.target.value)}>
            <option value="all">Tutti gli stati</option>
            {Object.entries(SUB_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <label className={s.check}><input type="checkbox" checked={onlyAnomalies} onChange={(e) => set(setOnlyAnomalies)(e.target.checked)} /> Solo anomalie</label>
        <button className={s.button} onClick={res.reload} disabled={res.loading}>{res.loading ? "Aggiorno…" : "Aggiorna"}</button>
        <button className={s.buttonGreen} onClick={() => downloadCsvText("certifyquiz-abbonamenti-filtrato.csv", toCsv(CSV_COLUMNS, filtered))} disabled={!filtered.length}>CSV filtrato</button>
        <button className={s.buttonGreen} onClick={() => downloadCsvText("certifyquiz-abbonamenti.csv", toCsv(CSV_COLUMNS, all))} disabled={!all.length}>CSV completo</button>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>Email</th><th>Stato</th><th>Piano</th><th className={s.num}>Importo</th><th className={s.num}>MRR</th>
            <th>Trial fino a</th><th>Rinnovo</th><th>Creato</th><th>Stripe</th><th>Anomalie</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const url = stripeSubscriptionUrl(r.id);
              return (
                <tr key={r.id}>
                  <td>{r.email || "—"}</td>
                  <td>
                    <Badge tone={TONE[r.status]}>{SUB_STATUS_LABELS[r.status] || r.status}</Badge>
                    {r.cancelAtPeriodEnd ? <Badge tone="warn">in disdetta</Badge> : null}
                  </td>
                  <td>{r.plan || "—"}</td>
                  <td className={s.num}>
                    {r.currency ? `${formatMoney(r.periodAmountMinor, r.currency)} / ${formatInterval(r.interval, r.intervalCount)}` : "—"}
                    {r.quantity > 1 ? ` × ${r.quantity}` : ""}{r.discount ? <div className={s.muted}>{r.discount}</div> : null}
                  </td>
                  <td className={s.num}>{r.status === "active" && r.currency ? formatMoney(r.mrrMinor, r.currency) : "—"}</td>
                  <td>{r.trialEnd ? formatDate(r.trialEnd) : "—"}</td>
                  <td>{r.status === "canceled" ? `Cancellato ${formatDate(r.canceledAt)}` : formatDate(r.currentPeriodEnd)}</td>
                  <td>{formatDate(r.createdAt)}</td>
                  <td className={s.mono}>{url ? <a href={url} target="_blank" rel="noreferrer noopener">{r.id}</a> : r.id}</td>
                  <td style={{ whiteSpace: "normal", minWidth: 160 }}><Anomalies list={r.anomalies} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!res.loading && rows.length === 0 ? <div className={s.empty}>Nessun abbonamento trovato.</div> : null}
      </div>
      <Pager page={page} pageSize={PAGE} total={filtered.length} onPage={setPage} />
    </div>
  );
}
