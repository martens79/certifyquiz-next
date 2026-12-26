"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

// Il Premium si attiva quando arriva la conferma di Stripe al server, di solito entro pochi secondi dal ritorno sul sito.
// Tentativi limitati (7 in un minuto) e fermi appena l'account risulta Premium: mai un ciclo, mai un "sincronizzato" anticipato.
export const PREMIUM_SYNC_DELAYS_MS = [0, 2000, 3000, 5000, 10000, 15000, 25000];

export function usePremiumSync(): "idle" | "ok" | "fail" {
  const { refreshMe, isPremiumUser } = useAuth();
  const [gaveUp, setGaveUp] = useState(false);
  // Al primo disegno lo stato e' quello del server: l'utente gia' Premium sta solo nella memoria del browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (isPremiumUser) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = (i: number) => {
      if (stopped) return;
      if (i >= PREMIUM_SYNC_DELAYS_MS.length) { setGaveUp(true); return; }
      timer = setTimeout(async () => {
        try { await refreshMe(); } catch { /* rete: si riprova al prossimo tentativo */ }
        attempt(i + 1);
      }, PREMIUM_SYNC_DELAYS_MS[i]);
    };
    attempt(0);
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [isPremiumUser, refreshMe]);

  if (!mounted) return "idle";
  return isPremiumUser ? "ok" : gaveUp ? "fail" : "idle";
}
