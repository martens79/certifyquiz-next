"use client";

import { formatMoney } from "@/lib/admin-sales";
import { Badge, ErrorBox, styles as s, useSales } from "./ui";

type Stats = {
  campaign: string; byStatus: Record<string, { orders: number; amountMinor: number }>; checkoutsCreated: number; conversion: number | null;
  grossMinor: number; netMinor: number; refunded: number; disputed: number;
  perCertification: { slug: string; orders: number; amountMinor: number }[]; perLang: Record<string, number>;
  grants: { activeNow: number; revoked: number; total: number; live: number }; duplicatePaymentsToRefund: number;
};

/** Christmas Pack 2026: statistiche dedicate, sola lettura. Gli ordini non si mescolano con Dolphin/Octopus/Premium. */
export default function PromoPanel({ token, campaign = "christmas-2026" }: { token: string; campaign?: string }) {
  const q = useSales<Stats>(`/promo/${campaign}`, token);
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data;
  if (!d) return <p role="status" className={s.muted} style={{ padding: 18 }}>Caricamento…</p>;
  const paid = d.byStatus.paid?.orders || 0;
  const cell = (label: string, value: string | number) => (
    <div style={{ padding: 12, border: "1px solid rgba(128,128,128,.3)", borderRadius: 10, minWidth: 140 }}>
      <div className={s.muted} style={{ fontSize: 12 }}>{label}</div><div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
    </div>
  );
  return (
    <div className={s.wrap} data-testid="promo-panel">
      <h2>Christmas Pack 2026</h2>
      {d.duplicatePaymentsToRefund > 0 && (
        <p role="alert"><Badge tone="bad">Azione richiesta</Badge> {d.duplicatePaymentsToRefund} doppio/i pagamento/i da rimborsare manualmente su Stripe.</p>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {cell("Checkout creati", d.checkoutsCreated)}
        {cell("Acquisti netti", paid)}
        {cell("Conversione", d.conversion === null ? "—" : `${d.conversion}%`)}
        {cell("Lordo", formatMoney(d.grossMinor))}
        {cell("Netto", formatMoney(d.netMinor))}
        {cell("Rimborsi", d.refunded)}
        {cell("Contestazioni", d.disputed)}
        {cell("Pass attivi", d.grants.activeNow)}
        {cell("Pass revocati", d.grants.revoked)}
      </div>
      <h3 style={{ marginTop: 18 }}>Per certificazione</h3>
      {d.perCertification.length ? <ul>{d.perCertification.map((r) => <li key={r.slug}>{r.slug}: {r.orders} · {formatMoney(r.amountMinor)}</li>)}</ul> : <p className={s.muted}>Nessuna vendita.</p>}
      <h3>Per lingua</h3>
      <p>{Object.entries(d.perLang).map(([l, n]) => `${l}: ${n}`).join(" · ") || "—"}</p>
    </div>
  );
}
