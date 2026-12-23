"use client";
// Stato dello Speciale Fine Anno dal SERVER, per banner, landing, guide e mappe. Le pagine guide/mappe sono in cache per
// un'ora: per questo il prezzo scontato non e' mai nell'HTML e compare solo se il server lo conferma adesso.
// Il countdown usa remainingMs del server e il tempo monotono trascorso, mai l'orologio del dispositivo.
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/auth";
import type { Locale } from "@/lib/paths";
import { parseSale, type SaleOffer, type SalePrice, type SaleResource, type SaleSnapshot } from "@/lib/promo-end-of-year";

const POLL_MS = 60000;
const ERROR_POLL_MS = 10000;
const ZERO_REFETCH_MS = 2000;

export type EndOfYearSale = {
  phase: "loading" | "error" | SaleSnapshot["state"];
  remainingMs: number; startsAt: number; endsAt: number; percentOff: number; mapsIncluded: boolean; offers: SaleOffer[];
  /** Prezzo scontato valido adesso, oppure null (= mostrare il listino). */
  priceOf: (type: SaleResource, slug: string) => SalePrice | null;
  refresh: () => void;
};

export function useEndOfYearSale(lang: Locale): EndOfYearSale {
  const [snap, setSnap] = useState<{ phase: EndOfYearSale["phase"]; data: SaleSnapshot | null }>({ phase: "loading", data: null });
  const [, setTick] = useState(0);
  const fetchedAt = useRef(0);
  const reload = useRef<() => void>(() => {});

  useEffect(() => {
    let alive = true, inflight = false, stopped = false;
    let lastLoad = -Infinity;
    let phase: EndOfYearSale["phase"] = "loading";
    let base = 0;
    const apply = (next: EndOfYearSale["phase"], data: SaleSnapshot | null) => {
      phase = next; base = data?.remainingMs ?? 0; fetchedAt.current = performance.now();
      setSnap({ phase: next, data });
    };
    const load = async () => {
      if (inflight) return;
      inflight = true; lastLoad = performance.now();
      try {
        const r = await apiFetch(`/promo/end-of-year-2026/offers?lang=${lang}`, { cache: "no-store" }, { redirectOnUnauthorized: false });
        if (!alive) return;
        // Backend senza questa campagna (404): come spenta, senza altri tentativi.
        const data = r.status === 404 ? parseSale({ id: "end-of-year-2026", state: "disabled" }) : r.ok ? parseSale(await r.json().catch(() => null)) : null;
        if (!alive) return;
        apply(data ? data.state : "error", data);
        stopped = data?.state === "disabled" || data?.state === "ended";
      } catch { if (alive) apply("error", null); }
      finally { inflight = false; }
    };
    reload.current = () => { stopped = false; void load(); };
    void load();
    const timer = setInterval(() => {
      if (stopped) return; // spenta o terminata: nessun traffico ne' ridisegno
      const since = performance.now() - lastLoad;
      const counting = phase === "active" || phase === "upcoming";
      if (counting) setTick((x) => x + 1);
      const left = base - (performance.now() - fetchedAt.current);
      if (since >= (phase === "error" ? ERROR_POLL_MS : POLL_MS) || (counting && left <= 0 && since >= ZERO_REFETCH_MS)) void load();
    }, 1000);
    // Dopo una sospensione del dispositivo il tempo trascorso puo' essere incompleto: si richiede subito al server.
    const onVisible = () => { if (document.visibilityState === "visible" && !stopped) void load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [lang]);

  const refresh = useCallback(() => reload.current(), []);
  const { data } = snap;
  const counting = snap.phase === "active" || snap.phase === "upcoming";
  const remainingMs = counting && data ? Math.max(0, data.remainingMs - (performance.now() - fetchedAt.current)) : 0;
  const live = snap.phase === "active" && remainingMs > 0; // a zero lo sconto sparisce subito, senza attendere il server
  return {
    phase: snap.phase, remainingMs, startsAt: data?.startsAt ?? 0, endsAt: data?.endsAt ?? 0, percentOff: data?.percentOff ?? 0,
    mapsIncluded: live && !!data?.mapsIncluded, offers: live && data ? data.offers : [],
    priceOf: (type, slug) => (live && data?.offers.find((o) => o.type === type && o.slug === slug)) || null,
    refresh,
  };
}
