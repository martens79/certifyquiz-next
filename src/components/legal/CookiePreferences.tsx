"use client";

import * as React from "react";
import { useConsent } from "@/components/analytics/ConsentProvider";
import type { Locale } from "@/lib/i18n";

const COPY: Record<Locale, { button: string; granted: string; denied: string; unknown: string }> = {
  it: { button: "Modifica la scelta sui cookie", granted: "Scelta attuale: Analytics accettati.", denied: "Scelta attuale: Analytics rifiutati.", unknown: "Scegli nel banner in fondo alla pagina." },
  en: { button: "Change your cookie choice", granted: "Current choice: analytics accepted.", denied: "Current choice: analytics rejected.", unknown: "Choose in the banner at the bottom of the page." },
  fr: { button: "Modifier votre choix sur les cookies", granted: "Choix actuel : statistiques acceptées.", denied: "Choix actuel : statistiques refusées.", unknown: "Faites votre choix dans la bannière en bas de page." },
  es: { button: "Cambiar tu elección de cookies", granted: "Elección actual: analítica aceptada.", denied: "Elección actual: analítica rechazada.", unknown: "Elige en el banner al pie de la página." },
};

/** Riapre il banner del consenso: revocare deve essere facile quanto accettare. */
export default function CookiePreferences({ lang }: { lang: Locale }) {
  const { status, ready, reopenConsent } = useConsent();
  const t = COPY[lang];
  return (
    <div className="mt-3">
      <p role="status">{ready ? t[status] : ""}</p>
      <button
        type="button"
        onClick={reopenConsent}
        disabled={!ready || status === "unknown"}
        className="mt-2 min-h-11 rounded-xl border border-slate-400 px-4 py-2 font-semibold disabled:opacity-60"
      >
        {t.button}
      </button>
    </div>
  );
}
