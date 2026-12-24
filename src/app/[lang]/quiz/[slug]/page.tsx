// src/app/[lang]/quiz/[slug]/page.tsx
// QuizTopicsPage — lista dei topic per certificazione, con SEO multilingua

import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getCertBySlug as getRegistryCertBySlug, CERT_SLUGS } from "@/certifications/registry";
import { isPlannedCertification, isPlannedPreviewEnabled } from "@/certifications/publication";
import TopicAccessBadge from "@/components/topics/TopicAccessBadge";
import FreePoolNotice from "@/components/topics/FreePoolNotice";
import { INDUSTRIAL_AUTOMATION_CERT_SLUG, INDUSTRIAL_AUTOMATION_LANGS, PLC_FREE_QUESTION_COUNT } from "@/lib/industrial-automation";
import { getCertBySlug as getDatabaseCertBySlug } from "@/lib/data";
import { resolveQuizCertSlug } from "@/lib/cert-ids";
import { getCategoryStyle, CERT_CATEGORY_BY_SLUG } from "@/lib/certs";
import { locales, isLocale, type Locale } from "@/lib/i18n";
import { categoryPath, type CategoryKey } from "@/lib/paths";
import { APPLE_DEVICE_SUPPORT_SLUG, APPLE_DEVICE_SUPPORT_MOCK_NOTICE } from "@/lib/apple-device-support-release";
import { EIPASS_USER_COPY, eipassTopicRow, orderEipassTopics } from "@/lib/eipass-user-release";

export const runtime = "nodejs";
export const revalidate = 60;
export const dynamicParams = true;

const RAW_SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com";
const SITE = RAW_SITE.replace(/\/+$/, "");
const API_BASE_URL = (process.env.API_BASE_URL || "").replace(/\/+$/, "");

// ─────────────────── Tipi ───────────────────
type TopicRow = {
  id: number;
  certification_id: number;
  title?: string;
  title_it?: string;
  title_en?: string;
  title_fr?: string;
  title_es?: string;
  description?: string;
  description_it?: string;
  description_en?: string;
  description_fr?: string;
  description_es?: string;

  // ✅ nuovi slug topic per linkare la TopicPage SEO
  slug_it?: string;
  slug_en?: string;
  slug_fr?: string;
  slug_es?: string;

  // topic gate (PLC Fundamentals): "free" | "premium", null for ordinary certifications
  access_tier?: "free" | "premium" | null;
};

// ─────────────────── Helpers ───────────────────

// 🔧 headers() nel tuo progetto è Promise<ReadonlyHeaders> → serve await
async function getInternalBase(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    if (!host) return "";
    const proto = h.get("x-forwarded-proto") || (process.env.VERCEL ? "https" : "http");
    return `${proto}://${host}`;
  } catch {
    return "";
  }
}

async function fetchTopics(certId: number): Promise<TopicRow[]> {
  try {
    const base = API_BASE_URL || (await getInternalBase());
    if (!base) return [];

    const url = API_BASE_URL
      ? `${API_BASE_URL}/topics/${certId}`
      : `${base}/api/backend/topics/${certId}`;

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    return (await res.json()) as TopicRow[];
  } catch {
    return [];
  }
}

// Segmento per /quiz (se un giorno cambi per EN, tocchi solo qui)
function quizSeg() {
  return "quiz";
}

/**
 * ✅ In questa sezione (/[lang]/quiz/...) la lingua è SEMPRE prefissata, anche per EN.
 * Quindi:
 *  - /en/quiz/ceh
 *  - /it/quiz/ceh
 */
function langPrefix(lang: Locale) {
  return `/${lang}`;
}

// ✅ builder URL pagina quiz topics per cert
function quizCertPath(lang: Locale, slug: string) {
  return `${langPrefix(lang)}/${quizSeg()}/${slug}`;
}

// ✅ builder URL quiz mixed
function quizMixedPath(lang: Locale, slug: string) {
  return `${langPrefix(lang)}/${quizSeg()}/${slug}/mixed`;
}

function certPath(lang: Locale, slug: string) {
  const base = lang === "en" ? "" : `/${lang}`;
  const seg = lang === "it" ? "certificazioni" : lang === "es" ? "certificaciones" : "certifications";
  return `${base}/${seg}/${slug}`;
}

// ✅ builder URL TopicPage SEO
function topicPagePath(lang: Locale, certSlug: string, topic: TopicRow) {
  const topicSlug =
    lang === "en"
      ? topic.slug_en || topic.slug_it
      : lang === "fr"
      ? topic.slug_fr || topic.slug_it
      : lang === "es"
      ? topic.slug_es || topic.slug_it
      : topic.slug_it;

  if (!topicSlug) return null;

  const base = lang === "en" ? "" : `/${lang}`;
  const seg =
    lang === "it"
      ? "certificazioni"
      : lang === "es"
      ? "certificaciones"
      : "certifications";

  return `${base}/${seg}/${certSlug}/${topicSlug}`;
}

// ✅ builder URL quiz mock exam
function quizMockExamPath(lang: Locale, slug: string) {
  return `${langPrefix(lang)}/${quizSeg()}/${slug}/mock-exam`;
}

// ✅ localizzazione topic: preferisci lingua corrente, fallback su base/it
function pickTopicField(t: TopicRow, lang: Locale, field: "title" | "description") {
  switch (lang) {
    case "en":
      return (t as any)[`${field}_en`] || (t as any)[field] || (t as any)[`${field}_it`] || "";
    case "fr":
      return (t as any)[`${field}_fr`] || (t as any)[field] || (t as any)[`${field}_it`] || "";
    case "es":
      return (t as any)[`${field}_es`] || (t as any)[field] || (t as any)[`${field}_it`] || "";
    default:
      return (t as any)[`${field}_it`] || (t as any)[field] || "";
  }
}

function shortCertName(slug: string) {
  const map: Record<string, string> = {
    "isc2-cc": "ISC2 CC",
    "comptia-a-plus": "CompTIA A+",
    "comptia-security-plus": "CompTIA Security+",
    "comptia-network-plus": "CompTIA Network+",
    "comptia-itf-plus": "CompTIA ITF+",
    "comptia-cloud-plus": "CompTIA Cloud+",
    "aws-cloud-practitioner": "AWS Cloud Practitioner",
    "aws-solutions-architect": "AWS Solutions Architect",
    "microsoft-azure-fundamentals": "Azure Fundamentals",
    "microsoft-ai": "Microsoft AI",
    "microsoft-csharp": "C#",
    "microsoft-sql-server": "SQL Server",
    "ccna": "CCNA",
    "cissp": "CISSP",
    "ceh": "CEH",
    "eipass": "EIPASS 7 Moduli User",
    "ecdl": "ECDL",
    "icdl": "ICDL",
  };

  return map[slug] ?? titleCase(slug.replace(/-/g, " "));
}
// Testi base per SEO pagina topics per cert
const SEO_BASE: Record<Locale, { quizLabel: string; desc: string }> = {
  it: { quizLabel: "Quiz", desc: "Allenati con i topic ufficiali di questa certificazione." },
  en: { quizLabel: "Quiz", desc: "Practice with the official topics of this certification." },
  fr: { quizLabel: "Quiz", desc: "Entraînez-vous avec les sujets officiels de cette certification." },
  es: { quizLabel: "Quiz", desc: "Entrena con los temas oficiales de esta certificación." },
};

function priorityQuizSeo(lang: Locale, slug: string, certName: string) {
  if (slug === "eipass") return { title: EIPASS_USER_COPY.metaTitle[lang], description: EIPASS_USER_COPY.description[lang] };
  if (slug === "ccna") {
    return {
      it: { title: "Quiz CCNA per argomento", description: "Scegli un argomento CCNA 200-301 e allenati con domande dedicate prima della simulazione completa." },
      en: { title: "Free CCNA Quiz by Topic — Practice 200-301 Questions", description: "Choose a CCNA 200-301 topic and practice focused questions before taking the complete mock test." },
      fr: { title: "Quiz CCNA gratuit par sujet", description: "Choisissez un sujet CCNA 200-301 et entraînez-vous avec des questions ciblées avant l'examen blanc." },
      es: { title: "Quiz CCNA gratis por tema", description: "Elige un tema de CCNA 200-301 y practica preguntas específicas antes del simulacro completo." },
    }[lang];
  }
  if (slug === "isc2-cc") {
    return {
      it: { title: "Quiz ISC2 CC per argomento", description: "Scegli un dominio ISC2 CC e allenati con domande mirate e spiegazioni prima del practice test completo." },
      en: { title: "Free ISC2 CC Quiz by Topic — Practice Questions", description: "Choose an ISC2 CC domain and practice focused exam questions with explanations before the complete practice test." },
      fr: { title: "Quiz ISC2 CC gratuit par sujet", description: "Choisissez un domaine ISC2 CC et entraînez-vous avec des questions ciblées et leurs explications." },
      es: { title: "Quiz ISC2 CC gratis por tema", description: "Elige un dominio de ISC2 CC y practica preguntas específicas con explicaciones." },
    }[lang];
  }
  return { title: `${SEO_BASE[lang].quizLabel} — ${certName}`, description: SEO_BASE[lang].desc };
}

const ogLocale = (lang: Locale) =>
  lang === "it" ? "it-IT" : lang === "en" ? "en-US" : lang === "fr" ? "fr-FR" : "es-ES";

// ✅ Alias/compat per slug quiz (vecchi link / hardcode / GSC)
function resolveQuizSlug(inputRaw: string): string {
  const input = (inputRaw || "").trim().toLowerCase();

  const ALIASES: Record<string, string> = {
    itfplus: "comptia-itf-plus",
    "cisco-ccna": "ccna",
    ecdl: "icdl",
    "mysql-certification": "mysql",
    javascript: "javascript-developer",
    java: "java-se",
    python: "python-developer",
    vmware: "vmware-vcp",
    "oracle-sql": "oracle-database-sql",
    "ibm-cloud": "ibm-cloud-v5",
    "aws-cloud": "aws-cloud-practitioner",
    "ai-fundamentals": "microsoft-ai-fundamentals",
    "azure-fundamentals": "microsoft-azure-fundamentals",
    "eipass-basic": "eipass",
  };

  return resolveQuizCertSlug(ALIASES[input] ?? input);
}

function categoryLabel(key: CategoryKey, lang: Locale) {
  const map: Record<CategoryKey, { it: string; en: string; fr: string; es: string }> = {
    default: {
      it: "Categoria",
      en: "Category",
      fr: "Catégorie",
      es: "Categoría",
    },

    "business-applications": {
      it: "Business Applications",
      en: "Business Applications",
      fr: "Business Applications",
      es: "Business Applications",
    },

    base: {
      it: "Base",
      en: "Basic",
      fr: "Bases",
      es: "Básico",
    },

    sicurezza: {
      it: "Sicurezza",
      en: "Security",
      fr: "Sécurité",
      es: "Seguridad",
    },

    reti: {
      it: "Reti",
      en: "Networking",
      fr: "Réseaux",
      es: "Redes",
    },

    cloud: {
      it: "Cloud",
      en: "Cloud",
      fr: "Cloud",
      es: "Cloud",
    },

    database: {
      it: "Database",
      en: "Database",
      fr: "Base de données",
      es: "Base de datos",
    },

    programmazione: {
      it: "Programmazione",
      en: "Programming",
      fr: "Programmation",
      es: "Programación",
    },

    virtualizzazione: {
      it: "Virtualizzazione",
      en: "Virtualization",
      fr: "Virtualisation",
      es: "Virtualización",
    },

    ai: {
      it: "Intelligenza Artificiale",
      en: "Artificial Intelligence",
      fr: "Intelligence Artificielle",
      es: "Inteligencia Artificial",
    },

    management: {
      it: "Management",
      en: "Management",
      fr: "Management",
      es: "Management",
    },

    "data-analytics": {
      it: "Data & Analytics",
      en: "Data & Analytics",
      fr: "Data & Analytics",
      es: "Datos y Analítica",
    },

    foundations: {
      it: "Foundations by CertifyQuiz",
      en: "Foundations by CertifyQuiz",
      fr: "Foundations by CertifyQuiz",
      es: "Foundations by CertifyQuiz",
    },

    "sistemi-operativi": {
      it: "Sistemi Operativi",
      en: "Operating Systems",
      fr: "Systèmes d'exploitation",
      es: "Sistemas Operativos",
    },

    "industrial-automation": {
      it: "Automazione industriale",
      en: "Industrial Automation",
      fr: "Automatisation industrielle",
      es: "Automatización industrial",
    },
  };

  const o = map[key] ?? map.default;
  return o[lang] ?? o.it;
}

function titleCase(s: string) {
  return s
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ─────────────────── Metadata ───────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const L: Locale = isLocale(lang) ? (lang as Locale) : "it";

const resolvedSlug = resolveQuizSlug(slug);
const certName = shortCertName(resolvedSlug);
const { title, description } = priorityQuizSeo(L, resolvedSlug, certName);

  const canonicalPath = quizCertPath(L, resolvedSlug);
  const canonical = `${SITE}${canonicalPath}`;

  const languages: Record<string, string> = {};
  for (const loc of locales as readonly Locale[]) {
    const localeKey =
      loc === "it" ? "it-IT" : loc === "en" ? "en-US" : loc === "fr" ? "fr-FR" : "es-ES";
    languages[localeKey] = `${SITE}${quizCertPath(loc as Locale, resolvedSlug)}`;
  }
  languages["x-default"] = `${SITE}${quizCertPath("en", resolvedSlug)}`;

  return {
    title,
    description,
    // Navigation/tool page: preserve discovery links, but keep the search index
    // focused on certification guides and substantial educational reviews.
    robots: { index: false, follow: true },
    alternates: { canonical, languages },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "CertifyQuiz",
      locale: ogLocale(L),
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

// ─────────────────── Pagina ───────────────────
export default async function QuizTopicsPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const L: Locale = isLocale(lang) ? (lang as Locale) : "it";

  const resolvedSlug = resolveQuizSlug(slug);

  const cert =
    getRegistryCertBySlug(resolvedSlug) ??
    (await getDatabaseCertBySlug(resolvedSlug, L));
  const certId = cert?.id;

  // Planned (not launched) certifications have no public quiz page, and PLC Fundamentals is
  // offered in EN/IT only. A local developer preview is the only exception.
  const registryCert = getRegistryCertBySlug(resolvedSlug);
  if (isPlannedCertification(registryCert) && !isPlannedPreviewEnabled()) notFound();
  if (resolvedSlug === INDUSTRIAL_AUTOMATION_CERT_SLUG && !INDUSTRIAL_AUTOMATION_LANGS.includes(L)) notFound();

  // ✅ QUI IL FIX IMPORTANTE
  const certName = shortCertName(resolvedSlug);
  

  if (!certId) {
    const list = [...CERT_SLUGS]
      .filter((s) => !isPlannedCertification(getRegistryCertBySlug(s)))
      .slice()
      .sort();

    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-bold mb-4">Quiz — Slug non mappato</h1>

        <p className="mb-2">
          Cliccato: <code className="bg-gray-100 px-2 py-1 rounded">{slug}</code>
        </p>

        <p className="mb-6 text-sm text-gray-600">
          Lo slug non esiste nel <code>registry</code> delle certificazioni.
          <span className="ml-1">Allinea i link/CTA allo slug reale (es. </span>
          <code className="bg-gray-100 px-2 py-1 rounded">eipass</code>
          <span>). </span>
        </p>

        <h2 className="text-lg font-semibold mb-2">Slug disponibili:</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {list.map((s) => (
            <li key={s} className="text-sm">
              <a className="text-blue-700 underline" href={quizCertPath(L, s)}>
                {s}
              </a>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  const rawCategoryKey = (CERT_CATEGORY_BY_SLUG[resolvedSlug] ?? "default") as CategoryKey;
  const styleCategoryKey: CategoryKey = rawCategoryKey === "default" ? "base" : rawCategoryKey;
  const css = getCategoryStyle(styleCategoryKey);

  const rawTopics = await fetchTopics(certId);
  const topics = resolvedSlug === "eipass" && certId === 3 ? orderEipassTopics(rawTopics.map(eipassTopicRow)) : rawTopics;
  // topic gate: only PLC Fundamentals today; the notice is for users who are not entitled
  const gatedPool = resolvedSlug === INDUSTRIAL_AUTOMATION_CERT_SLUG && topics.some((t) => t.access_tier === "premium");
  const categoryName = categoryLabel(rawCategoryKey, L);
  const base = SEO_BASE[L];
  const categoryHref =
    rawCategoryKey === "default" ? `${langPrefix(L)}/quiz-home` : categoryPath(L, rawCategoryKey);

 

  const mixedLabel =
    L === "it" ? "Quiz misto" : L === "en" ? "Mixed quiz" : L === "fr" ? "Quiz mixte" : "Quiz mixto";

  const mixedDesc =
    L === "it"
      ? "Domande miste da tutti i topic di questa certificazione."
      : L === "en"
      ? "Mixed questions from all topics of this certification."
      : L === "fr"
      ? "Questions mixtes de tous les sujets de cette certification."
      : "Preguntas mixtas de todos los temas de esta certificación.";

  const mixedCta =
    L === "it"
      ? "Avvia quiz misto →"
      : L === "en"
      ? "Start mixed quiz →"
      : L === "fr"
      ? "Lancer le quiz mixte →"
      : "Iniciar quiz mixto →";

  const mockLabel = resolvedSlug === "eipass" ? EIPASS_USER_COPY.practiceTitle[L] :
  L === "it"
    ? "Simulazione d'esame"
    : L === "en"
    ? "Mock Exam"
    : L === "fr"
    ? "Examen blanc"
    : "Simulación de examen";

const mockDesc = resolvedSlug === "eipass" ? EIPASS_USER_COPY.practiceNotice[L] :
  L === "it"
    ? "Simulazione d’esame con timer e punteggio finale."
    : L === "en"
    ? "Real exam simulation with time limit and final score."
    : L === "fr"
    ? "Examen blanc avec chronomètre et score final."
    : "Simulación de examen con temporizador y puntuación final.";

const mockCta = resolvedSlug === "eipass" ? `${EIPASS_USER_COPY.practiceTitle[L]} →` :
  L === "it"
    ? "Avvia simulazione 🎯 →"
    : L === "en"
    ? "Start Mock Exam 🎯 →"
    : L === "fr"
    ? "Lancer l'examen blanc 🎯 →"
    : "Iniciar simulación 🎯 →";

    const certBtnLabel =
  L === "it"
    ? "Pagina certificazione"
    : L === "en"
    ? "View certification"
    : L === "fr"
    ? "Voir la certification"
    : "Ver certificación";

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className={`rounded-2xl p-6 mb-8 shadow-sm ${css.header}`}>
        {/* Un solo H1; su desktop i link sono allineati ai lati. */}
        <div className="relative flex items-center mb-2">
          <div className="absolute left-0 hidden md:block">
            <Link
              href={certPath(L, resolvedSlug)}
              className="inline-flex items-center justify-center rounded-full border border-white/70 bg-white/70 px-4 py-1.5 text-sm font-semibold hover:bg-white"
              prefetch={false}
            >
              {certBtnLabel}
            </Link>
          </div>

          <h1 className="mx-auto text-2xl font-bold text-center">
            {base.quizLabel} — {certName}
          </h1>

          <div className="absolute right-0 hidden md:block">
            <Link
              href={categoryHref}
              className={`inline-flex items-center gap-2 text-xs font-extrabold px-3 py-1 rounded-full shadow-sm bg-white/80 border hover:bg-white transition ${
                css.header.split(" ").find((c) => c.startsWith("border-")) ?? "border-gray-200"
              }`}
              title={categoryName}
            >
              <span className="inline-block h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
              {categoryName}
            </Link>
          </div>
        </div>

        {/* Mobile (<md): pills centered below the shared title */}
        <div className="md:hidden">
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Link
              href={certPath(L, resolvedSlug)}
              className="inline-flex items-center justify-center rounded-full border border-white/70 bg-white/70 px-4 py-1.5 text-sm font-semibold hover:bg-white"
              prefetch={false}
            >
              {certBtnLabel}
            </Link>

            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full shadow-sm bg-white/70 border ${
                css.header.split(" ").find((c) => c.startsWith("border-")) ?? "border-gray-200"
              }`}
            >
              {categoryName}
            </span>
          </div>
        </div>

        {/* Subtitle */}
        <p className="text-sm opacity-70 text-center mt-3">
          {L === "it"
            ? `${topics.length} topic disponibili`
            : L === "en"
            ? `${topics.length} topics available`
            : L === "fr"
            ? `${topics.length} sujets disponibles`
            : `${topics.length} temas disponibles`}
        </p>
      </header>

      {/* 🔹 BOX QUIZ MISTO + MOCK EXAM (stessa riga) */}
      <section className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* --- Mixed quiz --- */}
          <div className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-base font-semibold">{mixedLabel}</h2>
              <p className="text-sm text-slate-700">{mixedDesc}</p>
              {gatedPool ? <FreePoolNotice certId={certId} lang={L} freeQuestions={PLC_FREE_QUESTION_COUNT} /> : null}
            </div>

            <Link
              href={quizMixedPath(L, resolvedSlug)}
              className="inline-flex items-center justify-center rounded-full border border-sky-500 px-4 py-1.5 text-sm font-semibold text-sky-700 hover:bg-sky-100"
            >
              {mixedCta}
            </Link>
          </div>

          {/* --- Mock exam --- */}
          <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-orange-50 px-4 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-base font-semibold">{mockLabel}</h2>
              <p className="text-sm text-slate-700">{resolvedSlug === APPLE_DEVICE_SUPPORT_SLUG ? APPLE_DEVICE_SUPPORT_MOCK_NOTICE[L] : mockDesc}</p>
              {gatedPool ? <FreePoolNotice certId={certId} lang={L} freeQuestions={PLC_FREE_QUESTION_COUNT} /> : null}
            </div>

            {resolvedSlug !== APPLE_DEVICE_SUPPORT_SLUG && <Link
              href={quizMockExamPath(L, resolvedSlug)}
              className="inline-flex items-center justify-center rounded-full border border-orange-500 px-4 py-1.5 text-sm font-semibold text-orange-700 hover:bg-orange-100"
            >
              {mockCta}
            </Link>}
          </div>
        </div>
      </section>

      {topics.length === 0 ? (
        <div className="text-gray-700">
          <p className="mb-2">
            Nessun topic disponibile (route OK, ma l’API ha risposto vuoto o non raggiungibile).
          </p>
          <p className="text-sm">
            Endpoint chiamato:&nbsp;
            <code className="bg-gray-100 px-2 py-1 rounded">
              {API_BASE_URL ? `${API_BASE_URL}/topics/${certId}` : `/api/backend/topics/${certId}`}
            </code>
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {topics.map((t) => {
            const title = pickTopicField(t, L, "title") || `Topic ${t.id}`;
            const desc = pickTopicField(t, L, "description") || "";
            const topicHref = topicPagePath(L, resolvedSlug, t);

            const ctaLabel =
              L === "it"
                ? "Apri topic →"
                : L === "en"
                ? "Open topic →"
                : L === "fr"
                ? "Ouvrir le sujet →"
                : "Abrir tema →";

            return (
              <li
                key={t.id}
                className={`rounded-2xl p-4 md:p-5 bg-white shadow-sm transition ${css.wrapper}`}
              >
                <div className="font-semibold">{title}</div>
                <TopicAccessBadge certId={certId} topicId={t.id} tier={t.access_tier} lang={L} />
                {desc && <div className="text-sm opacity-80 mt-1">{desc}</div>}

                {topicHref ? (
                  <Link href={topicHref} className="inline-block mt-3 text-blue-700 underline">
                    {ctaLabel}
                  </Link>
                ) : (
                  <span className="inline-block mt-3 text-gray-400">{ctaLabel}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
