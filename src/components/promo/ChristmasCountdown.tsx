"use client";
import { COPY, splitRemaining } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";

/** Countdown "puro": riceve i millisecondi residui calcolati dal server (usePromoCampaign). */
export default function ChristmasCountdown({ lang, remainingMs, label = "endsIn" }: { lang: Locale; remainingMs: number; label?: "endsIn" | "startsIn" }) {
  const t = COPY[lang];
  const p = splitRemaining(remainingMs);
  const cells: [number, string][] = [[p.days, t.d], [p.hours, t.h], [p.minutes, t.m], [p.seconds, t.s]];
  return (
    <div role="timer" aria-live="off" aria-label={`${t[label]} ${p.days} ${t.d} ${p.hours} ${t.h} ${p.minutes} ${t.m}`} data-testid="christmas-countdown">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider opacity-80">{t[label]}</p>
      <div className="flex gap-2">
        {cells.map(([n, u]) => (
          <div key={u} className="min-w-[3.6rem] rounded-xl bg-white/15 px-2 py-2 text-center ring-1 ring-white/25 backdrop-blur">
            <div className="text-2xl font-black tabular-nums leading-none">{String(n).padStart(2, "0")}</div>
            <div className="mt-1 text-[10px] uppercase tracking-wide opacity-80">{u}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
