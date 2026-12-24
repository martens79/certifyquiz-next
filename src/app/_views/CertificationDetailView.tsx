// src/app/_views/CertificationDetailView.tsx
import { getContentUpdates } from "@/lib/server/content-updates";
import { notFound, redirect } from "next/navigation";

import type { Locale } from "@/lib/i18n";
import { CERTS_BY_SLUG, type CertificationData } from "@/certifications/registry";
import {
  isCertificationOfferedInLang,
  isComingSoonCertification,
  isPlannedCertification,
  isPlannedPreviewEnabled,
} from "@/certifications/publication";
import { isEipassStandardSlug } from "@/lib/eipass-standard";
import CertificationPage from "@/components/CertificationPage";
import SapCertificationPlaceholder from "@/features/business-applications/SapCertificationPlaceholder";
import { getSapPlaceholderCertification } from "@/features/business-applications/data";
import { INDUSTRIAL_AUTOMATION_CERT_SLUG, INDUSTRIAL_AUTOMATION_LANGS } from "@/lib/industrial-automation";
import {
  getCertBySlug,
  getTopicsByCertSlug,
  getCertificationResources,
  type Cert,
} from "@/lib/data";
import { normalizeDbSlug } from "@/lib/cert-db-slug";
export const dynamic = "force-dynamic";

type Lang = Locale;

/* ------------------------------- Slug redirects ---------------------------------- */

const SLUG_REDIRECTS: Record<string, string> = {
  "cisco-ccst-security": "cisco-ccst-cybersecurity",
  "microsoft-ai-fundamentals": "microsoft-ai",
  "csharp-certification": "microsoft-csharp",
};

/* ------------------------------- DB/API slug aliases ---------------------------------- */

/* ------------------------------- Adapter ---------------------------------- */

const allLocales = (s: string) => ({ it: s, en: s, fr: s, es: s } as const);

const makeQuizRoute = (slug: string) =>
  ({
    it: `/it/quiz/${slug}`,
    en: `/en/quiz/${slug}`,
    fr: `/fr/quiz/${slug}`,
    es: `/es/quiz/${slug}`,
  } as const);

const makeBackRoute = () =>
  ({
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certificaciones",
  } as const);

type DynamicCertData = CertificationData & {
  questionCount?: number;
  questionCountByLang?: Partial<Record<Lang, number>>;
};

function adaptCertToRegistryShape(cert: Cert): DynamicCertData {
  const title = cert.title || cert.h1 || "Certification";
  const desc = cert.seoDescription || cert.intro || cert.title || "";
  const img = cert.imageUrl ?? "/og/cert-default.png";

  return {
    slug: cert.slug,
    imageUrl: img,
    officialUrl: "",

    title: allLocales(title),
    level: allLocales(""),
    description: allLocales(desc),

    topics: [] as const,
    extraContent: undefined,

    quizRoute: makeQuizRoute(cert.slug),
    backRoute: makeBackRoute(),

    questionCount: cert.questionCount,
    questionCountByLang: cert.questionCountByLang,
  };
}

/* ------------------------------------------------------------------------ */
/*                                  VIEW                                    */
/* ------------------------------------------------------------------------ */

export async function CertificationDetailView({
  lang,
  slug,
}: {
  lang: Lang;
  slug: string;
}) {
  const sapCertification = getSapPlaceholderCertification(slug);
  if (sapCertification) {
    return <SapCertificationPlaceholder lang={lang} cert={sapCertification} />;
  }

  if (SLUG_REDIRECTS[slug]) {
    const target = SLUG_REDIRECTS[slug];
    const prefix = lang === "en" ? "" : `/${lang}`;
    const seg =
      lang === "it"
        ? "certificazioni"
        : lang === "es"
        ? "certificaciones"
        : "certifications";

    redirect(`${prefix}/${seg}/${target}`);
  }

  const dbSlug = normalizeDbSlug(slug);

  const reg =
    (CERTS_BY_SLUG as Record<string, CertificationData | undefined>)[slug] ??
    (CERTS_BY_SLUG as Record<string, CertificationData | undefined>)[dbSlug];

  // Phase A contracts can live in the registry without publishing thin pages.
  // Planned certifications are 404 publicly; only a local developer preview renders them
  // (still noindex through the rollout guard).
  if (isPlannedCertification(reg) && !isPlannedPreviewEnabled()) return notFound();
  // Language routes outside the certification launch scope do not exist (EIPASS Standard: Italian only).
  if (reg && !isCertificationOfferedInLang(reg, lang)) return notFound();
  // EIPASS Standard is "coming soon": ONLY this Italian landing is public. It has no DB certification and
  // no quiz, so it is rendered from the registry alone, with no backend call at all and no link to any
  // module, topic or quiz page.
  if (reg && isEipassStandardSlug(reg.slug)) {
    if (!isComingSoonCertification(reg)) return notFound();
    const landing: DynamicCertData = { ...reg, questionCount: 0, questionCountByLang: { [lang]: 0 } };
    return <CertificationPage contentUpdates={await getContentUpdates()} lang={lang} data={landing} dbTopics={[]} hasScenarios={false} resources={null} />;
  }
  // PLC Fundamentals is offered in English and Italian only: no FR/ES landing.
  if (reg?.slug === INDUSTRIAL_AUTOMATION_CERT_SLUG && !INDUSTRIAL_AUTOMATION_LANGS.includes(lang)) return notFound();

  // `resources` sostituisce la vecchia fetch degli scenari e copre in una
  // sola chiamata TUTTI i conteggi della griglia "Materiale di studio"
  // (quiz, ripassi, guida, mappe, lab, scenari): senza di essa servirebbero
  // sei fetch. Le altre due restano perché portano contenuto — l'elenco
  // dei topic e i dati della certificazione — non conteggi.
  const contentUpdates = await getContentUpdates();
  const [dbTopics, cert, resources] = await Promise.all([
    getTopicsByCertSlug(dbSlug, lang),
    getCertBySlug(dbSlug, lang),
    getCertificationResources(dbSlug, lang),
  ]);

  const hasScenarios = (resources?.scenarios.count ?? 0) > 0;

  if (reg) {
    const data: DynamicCertData = {
      ...reg,
      questionCount: cert?.questionCount,
      questionCountByLang: cert?.questionCountByLang,
    };

    return (
      <CertificationPage
        contentUpdates={contentUpdates}
        lang={lang}
        data={data}
        dbTopics={dbTopics}
        hasScenarios={hasScenarios}
        resources={resources}
      />
    );
  }

  if (!cert) return notFound();

  const data = adaptCertToRegistryShape(cert);

  return (
    <CertificationPage
      contentUpdates={contentUpdates}
      lang={lang}
      data={data}
      dbTopics={dbTopics}
      hasScenarios={hasScenarios}
      resources={resources}
    />
  );
}
