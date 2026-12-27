"use client";
// Stato della campagna dal SERVER. L'offset serverNow-Date.now() e' misurato una volta per risposta:
// il countdown usa remainingMs del server meno il tempo trascorso in locale (monotono), mai l'orario del dispositivo.
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { startVisibleInterval } from "@/lib/visible-interval";
import { CHRISTMAS_CAMPAIGN, parseChristmasStatus, parseOfferPrice, type ChristmasPriceInfo, type LandingPhase, type PromoCampaign } from "@/lib/promo-christmas";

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
    const stopPoll = startVisibleInterval(() => void load(), POLL_MS);
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => { alive = false; stopPoll(); clearInterval(t); };
  }, []);
  void tick;
  const remainingMs = campaign ? Math.max(0, campaign.remainingMs - (performance.now() - fetchedAt.current)) : 0;
  // a zero la campagna sparisce subito; il server resta comunque l'autorita' al prossimo poll
  return { campaign: campaign && remainingMs > 0 ? campaign : null, loaded, remainingMs };
}

const ERROR_POLL_MS = 5000;
const ZERO_REFETCH_MS = 2000;

export type ChristmasLandingState = { phase: LandingPhase; remainingMs: number; startsAt: number; price: ChristmasPriceInfo | null };

/**
 * Stato della LANDING (distinto da usePromoCampaign, che resta "solo active" per banner/pricing/schede).
 * Fonte: /promo/christmas-2026/status (stato e tempi) + /offers (prezzo, valuta, durata). Il server e' l'unica autorita':
 * - risposta non valida / HTTP error / rete assente => phase "error" (mai "ended"), con ripolling rapido per il recupero;
 * - upcoming/active senza prezzo valido => "error" (nessun 0 EUR e nessun acquisto);
 * - a countdown esaurito si ri-interroga subito il server per il passaggio upcoming->active e active->ended.
 * Il countdown e' monotono: remainingMs del server meno performance.now() trascorso, mai l'orologio del dispositivo.
 */
export function useChristmasLanding(): ChristmasLandingState {
  const [snap, setSnap] = useState<{ phase: LandingPhase; baseMs: number; startsAt: number; price: ChristmasPriceInfo | null }>({ phase: "loading", baseMs: 0, startsAt: 0, price: null });
  const [, setTick] = useState(0);
  const fetchedAt = useRef(0);
  useEffect(() => {
    let alive = true;
    let inflight = false;
    let lastLoad = -Infinity;
    let phase: LandingPhase = "loading";
    let base = 0;
    const fail = () => { phase = "error"; fetchedAt.current = performance.now(); setSnap({ phase: "error", baseMs: 0, startsAt: 0, price: null }); };
    const load = async () => {
      if (inflight) return;
      inflight = true; lastLoad = performance.now();
      try {
        const r = await apiFetch("/promo/christmas-2026/status", { cache: "no-store" }, { redirectOnUnauthorized: false });
        const st = r.ok ? parseChristmasStatus(await r.json().catch(() => null)) : null;
        if (!alive) return;
        if (!st) return fail();
        let price: ChristmasPriceInfo | null = null;
        if (st.state === "upcoming" || st.state === "active") {
          const ro = await apiFetch("/promo/christmas-2026/offers", { cache: "no-store" }, { redirectOnUnauthorized: false });
          price = ro.ok ? parseOfferPrice(await ro.json().catch(() => null)) : null;
          if (!alive) return;
          if (!price) return fail();
        }
        fetchedAt.current = performance.now();
        phase = st.state; base = st.remainingMs;
        setSnap({ phase: st.state, baseMs: st.remainingMs, startsAt: st.startsAt, price });
      } catch { if (alive) fail(); }
      finally { inflight = false; }
    };
    void load();
    const t = setInterval(() => {
      setTick((x) => x + 1);
      const since = performance.now() - lastLoad;
      const left = base - (performance.now() - fetchedAt.current);
      const counting = phase === "upcoming" || phase === "active";
      if (since >= (phase === "error" ? ERROR_POLL_MS : POLL_MS) || (counting && left <= 0 && since >= ZERO_REFETCH_MS)) void load();
    }, 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const counting = snap.phase === "upcoming" || snap.phase === "active";
  const remainingMs = counting ? Math.max(0, snap.baseMs - (performance.now() - fetchedAt.current)) : 0;
  return { phase: snap.phase, remainingMs, startsAt: snap.startsAt, price: snap.price };
}
