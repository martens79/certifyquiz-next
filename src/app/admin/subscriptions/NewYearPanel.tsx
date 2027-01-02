"use client";

import { apiFetch } from "@/lib/auth";
import { useEffect, useState } from "react";
import { newYearCells, type NewYearAnalytics } from "@/lib/admin-newyear";
import { ErrorBox, styles as s } from "./ui";

/** Happy New Year 2027: aggregati dal ledger (sola lettura, endpoint admin). Mai mescolato con Christmas/Dolphin/Premium ordinario. */
export default function NewYearPanel({ token }: { token: string }) {
  const [d, setD] = useState<NewYearAnalytics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    apiFetch("/billing/newyear/admin/analytics", { cache: "no-store" }, { redirectOnUnauthorized: false })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 503 ? "Ledger New Year non attivo (NEWYEAR_LEDGER_ENABLED)" : r.status === 403 ? "Accesso riservato agli admin" : `HTTP ${r.status}`);
        if (alive) setD(j as NewYearAnalytics);
      })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : "Errore di caricamento"); });
    return () => { alive = false; };
  }, [token]);
  if (error) return <ErrorBox error={error} />;
  if (!d) return <p role="status" className={s.muted} style={{ padding: 18 }}>Caricamento…</p>;
  return (
    <div className={s.wrap} data-testid="newyear-panel">
      <h2>Happy New Year 2027</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {newYearCells(d).map(([label, value]) => (
          <div key={label} style={{ padding: 12, border: "1px solid rgba(128,128,128,.3)", borderRadius: 10, minWidth: 140 }}>
            <div className={s.muted} style={{ fontSize: 12 }}>{label}</div><div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
          </div>
        ))}
      </div>
      <p className={s.muted} style={{ marginTop: 12 }}>{d.note}</p>
      <p className={s.muted}>Aggiornato al {new Date(d.asOfSec * 1000).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}</p>
    </div>
  );
}
