"use client";

import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  CATEGORY_LABELS, WINDOW_LABELS, currenciesOf, formatDateTime, formatMoney, formatMoneyList,
  type ChartsResponse, type SalesSummary, type SubscriptionsResponse, type WindowKey,
} from "@/lib/admin-sales";
import { ErrorBox, Kpi, styles as s, useSales } from "./ui";

const WINDOWS: WindowKey[] = ["today", "yesterday", "d7", "d30", "d90", "month", "all"];

export default function SummaryPanel({ token }: { token: string }) {
  const sum = useSales<SalesSummary>("/summary", token);
  const subs = useSales<SubscriptionsResponse>("/subscriptions", token);
  const [range, setRange] = useState("28d");
  const charts = useSales<ChartsResponse>(`/charts?range=${range}`, token);
  const reloadAll = () => { sum.reload(); subs.reload(); charts.reload(); };
  const d = sum.data;
  const eur = (w: WindowKey) => d?.money?.[w]?.EUR;
  const other = (w: WindowKey) => currenciesOf(d?.money?.[w]).filter((c) => c !== "EUR");
  const loading = sum.loading || subs.loading || charts.loading;

  return (
    <div className={s.wrap}>
      <div className={s.intro}>
        <div>
          <h2>Riepilogo generale</h2>
          <p className={s.muted}>
            Incassi verificati sul saldo Stripe, giorni in ora di Roma.{d ? ` Aggiornato ${formatDateTime(d.generatedAt)}.` : ""}
          </p>
        </div>
        <button className={s.button} onClick={reloadAll} disabled={loading}>{loading ? "Aggiorno…" : "Aggiorna"}</button>
      </div>
      <ErrorBox error={sum.error} />

      <section className={s.section} aria-label="Incassi netti">
        <h3>Incassi al netto dei rimborsi (lordo − rimborsi)</h3>
        <p className={s.feeNote} role="note">
          Netto dopo le commissioni Stripe: <strong>non disponibile</strong>. {d ? d.fees.reason : "Le commissioni Stripe non sono salvate nel database."}
        </p>
        <div className={s.kpiGrid}>
          {WINDOWS.map((w) => (
            <Kpi key={w} strong={w === "today"} label={WINDOW_LABELS[w]}
              value={formatMoney(eur(w)?.net ?? 0)}
              sub={<>
                Lordo {formatMoney(eur(w)?.gross ?? 0)} · Rimborsi {formatMoney(eur(w)?.refunds ?? 0)}
                {other(w).map((c) => <div key={c}>+ {c}: {formatMoney(d!.money[w][c].net, c)}</div>)}
              </>} />
          ))}
        </div>
      </section>

      <section className={s.section} aria-label="Ricorrenti e una tantum">
        <h3>Ricorrenti e una tantum</h3>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr>
              <th>Periodo</th><th className={s.num}>Ricorrenti (Premium)</th><th className={s.num}>Una tantum</th>
              <th className={s.num}>Rimborsi</th><th className={s.num}>Netto rimborsi</th><th className={s.num}>Pagamenti</th>
            </tr></thead>
            <tbody>
              {WINDOWS.map((w) => {
                const m = eur(w);
                return (
                  <tr key={w}>
                    <td>{WINDOW_LABELS[w]}</td>
                    <td className={s.num}>{formatMoney(m?.recurring.net ?? 0)}</td>
                    <td className={s.num}>{formatMoney(m?.oneOff.net ?? 0)}</td>
                    <td className={s.num}>{formatMoney(m?.refunds ?? 0)}</td>
                    <td className={s.num}><strong>{formatMoney(m?.net ?? 0)}</strong></td>
                    <td className={s.num}>{m?.purchases ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={s.section} aria-label="Indicatori commerciali">
        <h3>Abbonamenti e vendite</h3>
        <ErrorBox error={subs.error} />
        <div className={s.kpiGrid}>
          <Kpi strong label="MRR reale" value={subs.data ? formatMoneyList(subs.data.mrr) : "—"}
            sub={subs.data ? <>Trial potenziale {formatMoneyList(subs.data.trialMrr)}<br />A rischio {formatMoneyList(subs.data.atRiskMrr)}</> : "Da Stripe"} />
          <Kpi label="Abbonamenti attivi" value={subs.data?.counts.active ?? "—"}
            sub={subs.data ? `${subs.data.counts.cancel_at_period_end} in disdetta a fine periodo` : undefined} />
          <Kpi label="Trial attivi" value={subs.data?.counts.trialing ?? "—"} />
          <Kpi label="Abbonamenti cancellati" value={subs.data?.counts.canceled ?? "—"}
            sub={subs.data ? `${subs.data.counts.past_due + subs.data.counts.unpaid} con pagamento non riuscito` : undefined} />
          <Kpi label="Dolphin venduti" value={d?.packages.all.dolphin ?? "—"} sub={d ? `Oggi ${d.packages.today.dolphin} · 30 gg ${d.packages.d30.dolphin}` : undefined} />
          <Kpi label="Octopus venduti" value={d?.packages.all.octopus ?? "—"} sub={d ? `Oggi ${d.packages.today.octopus} · 30 gg ${d.packages.d30.octopus}` : undefined} />
          <Kpi label="Acquisti singoli" value={d ? d.single.all.guides + d.single.all.maps : "—"}
            sub={d ? `Guide ${d.single.all.guides} · Mappe ${d.single.all.maps}` : undefined} />
          <Kpi label="Rimborsi" value={eur("all")?.refundsCount ?? 0}
            sub={d ? `${formatMoney(eur("all")?.refunds ?? 0)} totali · ${d.packages.all.refundedOrDisputed} pacchetti rimborsati/contestati` : undefined} />
        </div>
        {subs.data?.keyMode === "test" ? <p className={s.note}>Attenzione: il backend usa una chiave Stripe di TEST, l&apos;MRR non riflette i dati reali.</p> : null}
      </section>

      <section className={s.section} aria-label="Incassi per prodotto">
        <h3>Incassi per prodotto (EUR)</h3>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Prodotto</th>{(["today", "d7", "d30", "month", "all"] as WindowKey[]).map((w) => <th key={w} className={s.num}>{WINDOW_LABELS[w]}</th>)}</tr></thead>
            <tbody>
              {Object.keys(CATEGORY_LABELS).map((c) => (
                <tr key={c}>
                  <td>{CATEGORY_LABELS[c]}</td>
                  {(["today", "d7", "d30", "month", "all"] as WindowKey[]).map((w) => {
                    const m = eur(w)?.byCategory?.[c];
                    return <td key={w} className={s.num}>{formatMoney(m?.net ?? 0)}{m?.purchases ? ` (${m.purchases})` : ""}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ChartsSection data={charts.data} error={charts.error} range={range} onRange={setRange} />

      {d ? (
        <section className={s.section} aria-label="Note sui dati">
          <h3>Qualità e copertura dei dati</h3>
          <ul className={s.notes}>
            <li>{d.fees.reason}</li>
            <li>Prima ricevuta verificata: {d.coverage.firstLiveReceiptUtc ? formatDateTime(`${d.coverage.firstLiveReceiptUtc.replace(" ", "T")}Z`) : "nessuna"} ({d.coverage.liveReceipts} ricevute). Gli incassi precedenti non importati non compaiono negli importi, ma gli ordini restano nello storico.</li>
            <li>Ordini pacchetto venduti senza ricevuta verificata: {d.coverage.packageOrdersWithoutReceipt}; guide senza ricevuta: {d.coverage.guidePurchasesWithoutReceipt}.</li>
            <li>Accessi non commerciali esclusi dalle vendite — pacchetti: {Object.entries(d.nonCommercialAccess.packageEntitlements).filter(([k]) => k !== "purchase").map(([k, v]) => `${k} ${v}`).join(", ") || "nessuno"}{d.nonCommercialAccess.premiumWithoutSubscription ? `; Premium senza abbonamento: organizzazione ${d.nonCommercialAccess.premiumWithoutSubscription.organization}, manuale/legacy ${d.nonCommercialAccess.premiumWithoutSubscription.manualOrLegacy}` : ""}.</li>
            {!d.coverage.mapsTable ? <li>Tabella acquisti mappe non presente: le mappe vendute non sono conteggiate.</li> : null}
            {subs.data?.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ChartsSection({ data, error, range, onRange }: { data: ChartsResponse | null; error: string; range: string; onRange: (r: string) => void }) {
  const daily = useMemo(() => (data?.daily || []).map((p) => ({
    day: p.day.slice(5).split("-").reverse().join("/"),
    current: (p.current.net.EUR || 0) / 100,
    previous: (p.previous?.net.EUR || 0) / 100,
    nuovi: p.current.newSubscriptions, rinnovi: p.current.renewals,
    nuoviPrec: p.previous?.newSubscriptions || 0,
  })), [data]);
  const byCategory = useMemo(() => Object.keys(CATEGORY_LABELS)
    .map((c) => ({ name: CATEGORY_LABELS[c], current: data?.byCategory.current[c]?.count || 0, previous: data?.byCategory.previous[c]?.count || 0 }))
    .filter((r) => r.current || r.previous), [data]);
  const topCerts = useMemo(() => {
    const prev = new Map((data?.topCertifications.previous || []).map((c) => [c.slug, c.count]));
    return (data?.topCertifications.current || []).slice(0, 10).map((c) => ({ name: c.slug, current: c.count, previous: prev.get(c.slug) || 0 }));
  }, [data]);
  const otherCurrencies = useMemo(() => {
    const set = new Set<string>();
    for (const p of data?.daily || []) for (const c of Object.keys(p.current.gross)) if (c !== "EUR") set.add(c);
    return [...set];
  }, [data]);

  return (
    <section className={s.section} aria-label="Grafici commerciali">
      <div className={s.intro}>
        <h3>Grafici commerciali</h3>
        <label className={s.field}>Periodo (confrontato con il precedente di pari durata)
          <select className={s.select} value={range} onChange={(e) => onRange(e.target.value)}>
            <option value="7d">Ultimi 7 giorni</option>
            <option value="28d">Ultimi 28 giorni</option>
            <option value="90d">Ultimi 90 giorni</option>
          </select>
        </label>
      </div>
      <ErrorBox error={error} />
      {data ? <p className={s.muted}>{data.range.from} → {data.range.to} vs {data.range.previous.from} → {data.range.previous.to}{otherCurrencies.length ? ` · grafici in EUR (presenti anche ${otherCurrencies.join(", ")}, esclusi)` : ""}</p> : null}
      <div className={s.charts}>
        <figure style={{ margin: 0 }}>
          <figcaption className={s.kpiLabel}>Incassi netti giornalieri (EUR)</figcaption>
          <div className={s.chartBox} role="img" aria-label="Incassi netti giornalieri, periodo selezionato e precedente">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} minTickGap={20} />
                <YAxis tick={{ fontSize: 11 }} width={48} />
                <Tooltip formatter={(v) => formatMoney(Math.round(Number(v) * 100))} />
                <Legend />
                <Line type="monotone" dataKey="current" name="Periodo" stroke="#2563eb" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="previous" name="Precedente" stroke="#94a3b8" strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </figure>
        <figure style={{ margin: 0 }}>
          <figcaption className={s.kpiLabel}>Vendite per tipologia di prodotto (numero)</figcaption>
          <div className={s.chartBox} role="img" aria-label="Vendite per tipologia di prodotto">
            <ResponsiveContainer width="100%" height="100%">
              {/* Barre orizzontali: le etichette di categoria restano leggibili anche su mobile. */}
              <BarChart data={byCategory} layout="vertical" margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={110} interval={0} />
                <Tooltip /><Legend />
                <Bar dataKey="current" name="Periodo" fill="#2563eb" />
                <Bar dataKey="previous" name="Precedente" fill="#cbd5e1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
        <figure style={{ margin: 0 }}>
          <figcaption className={s.kpiLabel}>Certificazioni più vendute (pacchetti, guide, mappe)</figcaption>
          <div className={s.chartBox} role="img" aria-label="Certificazioni più vendute">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCerts} layout="vertical" margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={110} />
                <Tooltip /><Legend />
                <Bar dataKey="current" name="Periodo" fill="#0f766e" />
                <Bar dataKey="previous" name="Precedente" fill="#cbd5e1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
        <figure style={{ margin: 0 }}>
          <figcaption className={s.kpiLabel}>Andamento abbonamenti (primi pagamenti e rinnovi)</figcaption>
          <div className={s.chartBox} role="img" aria-label="Nuovi abbonamenti paganti e rinnovi per giorno">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} minTickGap={20} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={36} />
                <Tooltip /><Legend />
                <Line type="monotone" dataKey="nuovi" name="Nuovi paganti" stroke="#7c3aed" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="rinnovi" name="Rinnovi" stroke="#16a34a" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="nuoviPrec" name="Nuovi (prec.)" stroke="#cbd5e1" strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </figure>
      </div>
      {data && !data.daily.some((p) => p.current.purchases) ? <p className={s.empty}>Nessuna vendita verificata nel periodo.</p> : null}
    </section>
  );
}
