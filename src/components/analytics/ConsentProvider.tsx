"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { revokeConversionConsent, readStoredAnalyticsConsent } from "@/lib/checkout-analytics";
import { googleConsentState } from "@/lib/consent-mode";

const STORAGE_KEY = "cq_cookie_consent";
const LEGACY_JSON_KEY = "cq:cookie-consent";
const LEGACY_TEXT_KEY = "cookie-consent";

type ConsentStatus = "unknown" | "granted" | "denied";

type ConsentContextValue = {
  status: ConsentStatus;
  ready: boolean;
  setConsent: (accepted: boolean) => void;
  /** Riapre il banner. Finche' l'utente non sceglie di nuovo vale il rifiuto. */
  reopenConsent: () => void;
};

const ConsentContext = createContext<ConsentContextValue>({
  status: "unknown",
  ready: false,
  setConsent: () => {},
  reopenConsent: () => {},
});

function updateGoogleConsent(status: Exclude<ConsentStatus, "unknown">) {
  const gtag = (window as typeof window & {
    gtag?: (...args: unknown[]) => void;
  }).gtag;

  gtag?.("consent", "update", googleConsentState(status));
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConsentStatus>("unknown");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setStatus(readStoredAnalyticsConsent());
    } catch {
      setStatus("denied");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready && status === "denied") revokeConversionConsent();
  }, [ready, status]);

  function setConsent(accepted: boolean) {
    const nextStatus = accepted ? "granted" : "denied";
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ accepted, ts: Date.now() }));
      localStorage.setItem(
        LEGACY_JSON_KEY,
        JSON.stringify({ status: accepted ? "accepted" : "rejected", ts: Date.now() })
      );
      localStorage.setItem(LEGACY_TEXT_KEY, accepted ? "accepted" : "rejected");
    } catch {}
    if (!accepted) {
      revokeConversionConsent();
      try {
        localStorage.removeItem("cq_analytics_visitor");
        sessionStorage.removeItem("cq_analytics_session");
      } catch {}
    }
    updateGoogleConsent(nextStatus);
    setStatus(nextStatus);
  }

  function reopenConsent() {
    // Prima il rifiuto (salvato e comunicato a Google), poi il banner: chi lo ignora resta senza Analytics.
    setConsent(false);
    setStatus("unknown");
  }

  return (
    <ConsentContext.Provider value={{ status, ready, setConsent, reopenConsent }}>
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  return useContext(ConsentContext);
}
