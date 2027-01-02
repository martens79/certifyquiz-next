"use client";
import { useEffect, useRef, useState } from "react";
import { splitRemaining } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";

const L: Record<Locale, { label: string; d: string; h: string; m: string }> = {
  it: { label: "L'offerta termina tra", d: "giorni", h: "ore", m: "min" },
  en: { label: "Offer ends in", d: "days", h: "hrs", m: "min" },
  fr: { label: "L'offre se termine dans", d: "jours", h: "h", m: "min" },
  es: { label: "La oferta termina en", d: "días", h: "h", m: "min" },
};
/** Countdown basato sull'ora del SERVER (endsAt - serverNow), non sull'orologio del dispositivo; si riallinea a ogni aggiornamento dell'offerta. Solo informativo: non concede nulla. */
export default function NewYearCountdown({ lang, endsAt, serverNow }: { lang: Locale; endsAt: number; serverNow: number }) {
  const base = useRef(performance.now());
  const [tick, setTick] = useState(0);
  useEffect(() => { base.current = performance.now(); setTick((x) => x + 1); }, [endsAt, serverNow]);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  void tick;
  const remaining = endsAt - (serverNow + (performance.now() - base.current));
  if (!Number.isFinite(remaining) || remaining <= 0) return null;
  const p = splitRemaining(remaining); const t = L[lang];
  const cells: [number, string][] = [[p.days, t.d], [p.hours, t.h], [p.minutes, t.m]];
  return (
    <div role="timer" aria-live="off" aria-label={`${t.label} ${p.days} ${t.d} ${p.hours} ${t.h} ${p.minutes} ${t.m}`} data-testid="newyear-countdown" className="my-3">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-80">{t.label}</p>
      <div className="flex gap-2">
        {cells.map(([n, u]) => (
          <div key={u} className="min-w-[3.4rem] rounded-xl bg-indigo-50 px-2 py-1.5 text-center ring-1 ring-indigo-200">
            <div className="text-xl font-black tabular-nums leading-none text-indigo-900">{String(n).padStart(2, "0")}</div>
            <div className="mt-1 text-[10px] uppercase tracking-wide text-indigo-700">{u}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
