"use client";

import { useEffect, useState } from "react";
import ContentUpdateBadge from "@/components/certification/ContentUpdateBadge";
import { normalizeSlug } from "@/lib/cert-slug";
import { CONTENT_UPDATES, getActiveContentBadges, parseRemoteUpdates, type ContentUpdate } from "@/lib/content-update-badges";
import { apiFetch } from "@/lib/auth";
import { certPath, type Locale } from "@/lib/paths";
import { detectTwa } from "@/lib/twa";
import { isPackageCertificationOfferedInLang, isEipassStandardSlug, EIPASS_STANDARD_PACKAGE_NAME } from "@/lib/eipass-standard";
import { EIPASS_USER_COPY, EIPASS_USER_SLUG } from "@/lib/eipass-user-release";
import { packageCertificationName } from "@/lib/icdl-package";

type Cert = { slug: string; name: string; fromPriceMinor: number; currency: string };

const TEXT = {
  it: {
    title: "Preferisci pagare una volta sola?",
    body: "Per alcune certificazioni trovi pacchetti dedicati con un pagamento unico, senza rinnovo. La scheda di ogni pacchetto indica cosa include e quanto dura.",
    from: "da",
  },
  en: {
    title: "Prefer to pay once?",
    body: "Some certifications have dedicated packages with a one-time payment and no renewal. Each package card shows what is included and how long access lasts.",
    from: "from",
  },
  fr: {
    title: "Vous préférez payer une seule fois ?",
    body: "Certaines certifications ont des packs dédiés, en paiement unique et sans renouvellement. La fiche de chaque pack indique son contenu et la durée de l'accès.",
    from: "à partir de",
  },
  es: {
    title: "¿Prefieres pagar una sola vez?",
    body: "Algunas certificaciones tienen paquetes propios con un pago único, sin renovación. La ficha de cada paquete indica qué incluye y cuánto dura el acceso.",
    from: "desde",
  },
} as const;

const NUMBER_LOCALE: Record<Locale, string> = {
  it: "it-IT",
  en: "en-IE",
  fr: "fr-FR",
  es: "es-ES",
};

export default function PackagesUpsell({ lang }: { lang: Locale }) {
  const t = TEXT[lang];
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [updateLabels, setUpdateLabels] = useState<Record<string, string>>({});

  // Il blocco compare solo dopo il caricamento lato client: nessun rischio di divergenza col server.
  useEffect(() => {
    let alive = true;
    const apply = (updates: ReadonlyArray<ContentUpdate>) => {
      if (!alive) return;
      const active = getActiveContentBadges(lang, new Date(), updates);
      setUpdateLabels(Object.fromEntries(active.map((b) => [b.slug, b.label])));
    };
    apply(CONTENT_UPDATES);
    apiFetch("/content-updates", { cache: "default" })
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => apply([...CONTENT_UPDATES, ...parseRemoteUpdates(v)]))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [lang]);

  useEffect(() => {
    if (detectTwa()) return;
    let alive = true;
    apiFetch(`/packages/certifications?lang=${lang}`, { cache: "default" })
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => {
        if (!alive) return;
        // EIPASS Standard is Italian-only (other-language routes are 404); the two EIPASS paths get unambiguous names.
        const list: Cert[] = (v?.certifications || [])
          .filter((c: Cert) => isPackageCertificationOfferedInLang(c.slug, lang))
          .map((c: Cert) => ({
            ...c,
            name: c.slug === EIPASS_USER_SLUG ? EIPASS_USER_COPY.name[lang] : isEipassStandardSlug(c.slug) ? EIPASS_STANDARD_PACKAGE_NAME : packageCertificationName(c.slug, c.name, lang) ?? c.name,
          }));
        setCerts(list);
      })
      .catch(() => {
        if (alive) setCerts([]);
      });
    return () => {
      alive = false;
    };
  }, [lang]);

  if (!certs || certs.length === 0) return null;

  const money = (minor: number, currency: string) =>
    new Intl.NumberFormat(NUMBER_LOCALE[lang], {
      style: "currency",
      currency,
    }).format(minor / 100);

  return (
    <section className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-6">
      <div className="text-lg font-semibold text-indigo-950">{t.title}</div>
      <p className="mt-1 text-sm text-indigo-900/80">{t.body}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {certs.map((c) => (
          <a
            key={c.slug}
            href={`${certPath(lang, c.slug)}#package-title`}
            className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-300 bg-white px-4 py-2 text-sm font-medium text-indigo-950 transition hover:border-indigo-500 hover:bg-indigo-100"
          >
            {c.name}
            <span className="text-indigo-500">
              · {t.from} {money(c.fromPriceMinor, c.currency)}
            </span>
            {updateLabels[normalizeSlug(c.slug)] ? <ContentUpdateBadge label={updateLabels[normalizeSlug(c.slug)]} /> : null}
          </a>
        ))}
      </div>
    </section>
  );
}
