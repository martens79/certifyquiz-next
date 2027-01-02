"use client";
// Offerta dal SERVER, aggiornata ogni minuto. Nessun dato = nessun rendering (mai un prezzo non verificato).
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import type { Locale } from "@/lib/paths";
import { offerIsPurchasable, type NewYearOffer } from "@/lib/promo-newyear";

export function useNewYearOffer(lang: Locale): { offer: NewYearOffer | null; loaded: boolean; purchasable: boolean } {
  const [offer, setOffer] = useState<NewYearOffer | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await apiFetch(`/billing/newyear/offer?lang=${lang}`, { cache: "no-store" }, { redirectOnUnauthorized: false });
        const j = r.ok ? ((await r.json()) as NewYearOffer) : null;
        if (alive) setOffer(j && j.campaign === "new-year-2027" ? j : null);
      } catch { if (alive) setOffer(null); }
      finally { if (alive) setLoaded(true); }
    };
    void load();
    const t = setInterval(() => void load(), 60000);
    return () => { alive = false; clearInterval(t); };
  }, [lang]);
  return { offer, loaded, purchasable: offerIsPurchasable(offer) };
}
