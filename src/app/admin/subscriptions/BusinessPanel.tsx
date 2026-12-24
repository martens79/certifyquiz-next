"use client";

import { useState } from "react";
import { buildQuery, formatMoney, formatDateTime, type BusinessSales } from "@/lib/admin-sales";
import { Badge, ErrorBox, Field, Pager, styles as s, useDebounced, useSales } from "./ui";

const statuses = {
  all: "Tutti", paid: "Pagati", partial: "Rimborso parziale", refunded: "Rimborso totale",
  disputed: "Contestazioni bloccanti", dispute_open: "Contestazione aperta", dispute_resolved: "Contestazione risolta",
  dispute_lost: "Contestazione persa", dispute_unknown: "Contestazione non classificata",
};
const disputes: Record<string, string> = { none:"Nessuna",open:"Aperta / in esame",resolved:"Vinta / warning chiuso",lost:"Persa",unknown:"Da verificare" };

export default function BusinessPanel({ token }: { token: string }) {
  const [q,setQ] = useState("");
  const [mode,setMode] = useState("live");
  const [status,setStatus] = useState("all");
  const [page,setPage] = useState(1);
  const search = useDebounced(q);
  const path = `/business${buildQuery({q:search.trim(),mode,status,page,pageSize:25})}`;
  const list = useSales<BusinessSales>(path,token);
  // Never show a previous filter/mode result while another request is in flight.
  const data = list.data?.mode === mode && list.data?.status === status && list.data?.page === page ? list.data : null;
  return <div className={s.wrap}>
    <h2>Business e Scuole</h2>
    <p className={s.note}>Registro organizzativo in sola lettura, separato dalle vendite personali. Il netto dei rimborsi non è il saldo Stripe: esclude commissioni e movimenti delle contestazioni. Le quantità fatturate ai rinnovi non sono nuove licenze vendute.</p>
    <div className={s.toolbar}>
      <Field label="Organizzazione"><input className={s.input} type="search" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} /></Field>
      <Field label="Modalità"><select aria-label="Modalità" className={s.select} value={mode} onChange={e=>{setMode(e.target.value);setPage(1);}}><option value="live">Live — pagamenti reali</option><option value="test">Test — Sandbox</option><option value="unknown">Non classificato</option></select></Field>
      <Field label="Pagamento / contestazione"><select aria-label="Pagamento / contestazione" className={s.select} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}>{Object.entries(statuses).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
      <button className={s.button} onClick={list.reload} disabled={list.loading}>Aggiorna</button>
      <Badge tone={mode==='live'?'ok':'warn'}>{mode==='live'?'LIVE':mode==='test'?'TEST — escluso dagli incassi Live':'NON CLASSIFICATO — escluso dagli incassi Live'}</Badge>
    </div>
    <ErrorBox error={list.error}/>
    {list.loading?<p role="status">Caricamento…</p>:null}
    {data?.sourceReady===false?<p role="status" className={s.note}>Registro non disponibile: migrazione Business billing richiesta. Nessun dato storico è stato classificato automaticamente.</p>:null}
    {!list.loading && !list.error && data?.sourceReady ? <>
      {data.totals.map(t=><p key={t.currency}><strong>{t.currency}</strong> · Pagato {formatMoney(t.gross,t.currency)} · Rimborsi {formatMoney(t.refunds,t.currency)} · Netto dei rimborsi {formatMoney(t.net,t.currency)} · {t.payments} pagamenti · {t.partialRefunds} rimborsi parziali · {t.disputes} contestazioni bloccanti</p>)}
      <div className={s.tableWrap}><table className={s.table}><caption>Pagamenti e capacità attuale del piano; la capacità si ripete sulle fatture dello stesso abbonamento e non va sommata.</caption>
        <thead><tr><th>Organizzazione</th><th>Acquisto / rinnovo</th><th>Licenze e accesso</th><th>Pagato</th><th>Rimborsi</th><th>Netto dei rimborsi</th><th>Contestazione</th><th>Rinnovo e tolleranza</th><th>Stripe</th></tr></thead>
        <tbody>{data.rows.map(r=><tr key={r.id}>
          <td><strong>{r.organizationName}</strong><br/>{r.organizationType==='education'?'Scuola':'Business'}<br/><small>{r.organizationId}</small></td>
          <td>{r.sourceType==='checkout'?'Una tantum':r.sourceType==='proration'?'Aggiunta / prorata':'Fattura ricorrente'}<br/>{formatDateTime(r.paidAt)}<br/><small>{r.orderId}</small><br/>{r.orderStatus}</td>
          <td>Quantità fatturata: {r.quantity}<br/>Capacità del piano: {r.purchasedCapacity??'—'}<br/>Assegnazioni: {r.assignments} · Inviti: {r.reservations}<br/>Non assegnati: {r.unassignedCapacity??'—'} · Disponibili ora: {r.availableCapacity}<br/>{r.licenceStatus??'Nessun pool'}</td>
          <td>{formatMoney(r.paidMinor,r.currency)}</td><td>{formatMoney(r.refundedMinor,r.currency)}{r.partialRefund?<Badge tone="info">Parziale — gestione manuale</Badge>:null}{r.refundedMinor===r.paidMinor?<Badge tone="bad">Totale</Badge>:null}</td><td>{formatMoney(r.netMinor,r.currency)}</td>
          <td><Badge tone={r.disputed?'bad':'info'}>{disputes[r.disputeState??'unknown']??'Da verificare'}</Badge></td>
          <td>{r.subscriptionStatus??'—'}{r.cancelAtPeriodEnd?<><br/>Cancellazione a fine periodo</>:null}<br/>Periodo pagato: {formatDateTime(r.paidPeriodEnd)}<br/>Accesso: {formatDateTime(r.accessEnd)}{r.inGrace?<Badge tone="warn">Tolleranza rinnovo 72 ore</Badge>:null}</td>
          <td><code>{r.stripeReference}</code><br/><code>{r.paymentIntentId??'—'}</code></td>
        </tr>)}</tbody>
      </table></div>
      {data.rows.length===0?<p>Nessun pagamento per questi filtri.</p>:null}
      <Pager page={page} pageSize={25} total={data.total} onPage={setPage}/>
    </>:null}
  </div>;
}
