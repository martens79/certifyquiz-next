"use client";
// Stato della campagna dal SERVER. L'offset serverNow-Date.now() e' misurato una volta per risposta:
// il countdown usa remainingMs del server meno il tempo trascorso in locale (monotono), mai l'orario del dispositivo.
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { CHRISTMAS_CAMPAIGN, type PromoCampaign } from "@/lib/promo-christmas";

const POLL_MS = 30000;

export function usePromoCampaign(): { campaign: PromoCampaign | null; loaded: boolean; remainingMs: number } {
  const [campaign, setCampaign] = useState<PromoCampaign | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(0);
  const fetchedAt = useRef(0);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await apiFetch("/promo/active", { cache: "no-store" });
        const j = r.ok ? await r.json() : null;
        if (!alive) return;
        const c = j?.campaign && j.campaign.id === CHRISTMAS_CAMPAIGN && j.campaign.state === "active" ? (j.campaign as PromoCampaign) : null;
        fetchedAt.current = performance.now();
        setCampaign(c);
      } catch { if (alive) setCampaign(null); }
      finally { if (alive) setLoaded(true); }
    };
    void load();
    const poll = setInterval(() => void load(), POLL_MS);
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => { alive = false; clearInterval(poll); clearInterval(t); };
  }, []);
  void tick;
  const remainingMs = campaign ? Math.max(0, campaign.remainingMs - (performance.now() - fetchedAt.current)) : 0;
  // a zero la campagna sparisce subito; il server resta comunque l'autorita' al prossimo poll
  return { campaign: campaign && remainingMs > 0 ? campaign : null, loaded, remainingMs };
}
