"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { COPY, daysLeft } from "@/lib/promo-christmas";
import { formatAccessDate } from "@/lib/commercial-packages";
import type { Locale } from "@/lib/paths";

/** Giorni residui del Christmas Pack. Nessun dato = nessun rendering. Le guide/mappe valgono per la sola certificazione scelta. */
export default function ChristmasProfileStatus({ lang }: { lang: Locale }) {
  const [ends, setEnds] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    apiFetch("/auth/me", { cache: "no-store" }, { redirectOnUnauthorized: false })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { const u = j?.user ?? j; if (alive && u?.premiumPass && u.premiumPassEndsAt) setEnds(String(u.premiumPassEndsAt)); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!ends) return null;
  const n = daysLeft(ends);
  if (n <= 0) return null;
  const t = COPY[lang];
  return (
    <section data-testid="christmas-profile" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-slate-900 dark:border-red-900 dark:bg-red-950 dark:text-slate-100">
      <h3 className="font-black">🎄 {t.profileTitle}</h3>
      <p className="mt-1 text-2xl font-black">{t.profileLeft(n)}</p>
      <p className="text-sm opacity-80">{t.profileUntil} {formatAccessDate(ends, lang)} · {t.noRenew}</p>
    </section>
  );
}
