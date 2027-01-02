"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/components/auth/AuthProvider";
import s from "./sales.module.css";

// Abbonamenti e vendite: tutte le sottosezioni stanno qui, sotto la voce Admin "Abbonamenti" (nessun menu duplicato).
// Ogni sottosezione carica i propri dati solo quando viene aperta.
const loading = () => <p role="status" className={s.muted} style={{ padding: 18 }}>Caricamento…</p>;
const SummaryPanel = dynamic(() => import("./SummaryPanel"), { loading });
const PremiumPanel = dynamic(() => import("./PremiumPanel"), { loading });
const PackagesPanel = dynamic(() => import("./PackagesPanel"), { loading });
const SinglesPanel = dynamic(() => import("./SinglesPanel"), { loading });
const TransactionsPanel = dynamic(() => import("./TransactionsPanel"), { loading });
const PromoPanel = dynamic(() => import("./PromoPanel"), { loading });
const NewYearPanel = dynamic(() => import("./NewYearPanel"), { loading });
const BusinessPanel = dynamic(() => import("./BusinessPanel"), { loading });

const TABS = [
  ["summary", "Riepilogo generale"],
  ["premium", "Abbonamenti Premium"],
  ["dolphin", "Dolphin Study"],
  ["octopus", "Octopus Complete"],
  ["singles", "Guide e mappe"],
  ["promo", "Christmas Pack"],
  ["newyear", "Happy New Year"],
  ["business", "Business e Scuole"],
  ["transactions", "Storico transazioni"],
] as const;
type Tab = (typeof TABS)[number][0];

export default function AdminSubscriptionsClient() {
  const { token } = useAuth();
  const [tab, setTab] = useState<Tab>("summary");
  if (!token) return null;

  return (
    <div>
      <div className={s.wrap} style={{ paddingBottom: 0 }}>
        <p className={s.muted}>Abbonamenti e vendite · sola lettura, nessuna modifica a Stripe o agli accessi</p>
        <div className={s.tabs} role="tablist" aria-label="Sezioni abbonamenti e vendite">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" id={`sales-tab-${id}`} aria-selected={tab === id} aria-controls="sales-panel"
              className={s.tab} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id="sales-panel" aria-labelledby={`sales-tab-${tab}`}>
        {tab === "summary" ? <SummaryPanel token={token} /> : null}
        {tab === "premium" ? <PremiumPanel token={token} /> : null}
        {tab === "dolphin" ? <PackagesPanel key="dolphin" token={token} product="dolphin-study" title="Dolphin Study" /> : null}
        {tab === "octopus" ? <PackagesPanel key="octopus" token={token} product="octopus-complete" title="Octopus Complete" /> : null}
        {tab === "promo" ? <PromoPanel token={token} /> : null}
        {tab === "newyear" ? <NewYearPanel token={token} /> : null}
        {tab === "singles" ? <SinglesPanel token={token} /> : null}
        {tab === "transactions" ? <TransactionsPanel token={token} /> : null}
        {tab === "business" ? <BusinessPanel token={token} /> : null}
      </div>
    </div>
  );
}
