"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { usePromoCampaign } from "@/lib/promo-client";
import { COPY } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";
import ChristmasCheckout from "./ChristmasCheckout";

/** Card nella pagina di una certificazione: visibile solo con campagna attiva e offerta per quello slug. */
export default function ChristmasCertCard({ lang, slug, name }: { lang: Locale; slug: string; name: string }) {
  const { campaign } = usePromoCampaign();
  const [has, setHas] = useState(false);
  // `campaign` e' un oggetto nuovo a ogni controllo (30 s): dipendere da lui rileggeva le offerte ogni volta.
  const active = !!campaign;
  useEffect(() => {
    if (!active) return;
    let alive = true;
    apiFetch("/promo/christmas-2026/offers", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) setHas(!!j?.offers?.some((o: { certificationSlug: string }) => o.certificationSlug === slug)); }).catch(() => {});
    return () => { alive = false; };
  }, [active, slug]);
  if (!campaign || !has) return null;
  const t = COPY[lang];
  return (
    <section data-testid="christmas-cert-card" className="my-5 rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-emerald-50 p-5 text-slate-900 dark:border-red-900 dark:from-red-950/60 dark:to-emerald-950/50 dark:text-slate-100">
      <span className="rounded-full bg-red-700 px-3 py-1 text-xs font-bold uppercase text-white">🎄 {t.badge}</span>
      <h2 className="mt-2 text-lg font-black">{t.cardTitle(name)}</h2>
      <p className="mb-3 text-sm opacity-80">{t.cardText}</p>
      <ChristmasCheckout lang={lang} fixedSlug={slug} source="christmas_cert_card" />
    </section>
  );
}
