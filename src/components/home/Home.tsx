"use client";

import RecentUpdatesStrip from "@/components/certification/RecentUpdatesStrip";
import type { ActiveContentBadge } from "@/lib/content-update-badges";
import Link from "next/link";
import GeoRecommendations from "./GeoRecommendations";
import Image from "next/image";
import React from "react";

import { HOME_GEO_ENABLED } from "@/lib/home-geo";
import { withLang } from "@/lib/i18n";
import { categoryPath, certificationsPath, type CategoryKey, type Locale } from "@/lib/paths";
import { trackEvent } from "@/lib/analytics";

import BlogTeaser from "@/components/BlogTeaser";
import logo from "@/../public/images/logo-certifyquiz.png";
import PathBox from "@/components/home/PathBox";
import HomeFeatureCarousel from "@/components/home/HomeFeatureCarousel";
import ResourceTypesSection from "@/components/home/ResourceTypesSection";
import BrandLineBand from "@/components/home/BrandLineBand";
import NextChapterSection from "@/components/home/NextChapterSection";
import AssessmentEntrySection from "@/components/home/AssessmentEntrySection";
import MethodSection from "@/components/home/MethodSection";
import ChristmasBanner from "@/components/promo/ChristmasBanner";
import EndOfYearBanner from "@/components/promo/EndOfYearBanner";
import NewYearBanner from "@/components/promo/NewYearBanner";
import MobileCertFinder, { type FinderCategory } from "@/components/home/MobileCertFinder";
import type { FinderCert } from "@/lib/home-finder";
import {
  BrainCircuit,
  LockKeyhole,
  Network,
  Cloud,
  Database,
  Code,
  Layers,
  Cpu,
  BriefcaseBusiness,
  BarChart3,
  Boxes,
  MonitorCog,
  Factory,
} from "lucide-react";

/* Helpers */
function L(o: { it: string; en: string; fr: string; es: string }, lang: Locale) {
  return o[lang] ?? o.it;
}

/* Colori coerenti (statici, no classi dinamiche Tailwind) */
const CATEGORY_UI: Record<
  Exclude<CategoryKey, "default">,
  { bg: string; border: string; ring: string }
> = {
  base: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    ring: "hover:ring-2 hover:ring-blue-200/60",
  },
  sicurezza: {
    bg: "bg-red-50",
    border: "border-red-200",
    ring: "hover:ring-2 hover:ring-red-200/60",
  },
  reti: {
    bg: "bg-green-50",
    border: "border-green-200",
    ring: "hover:ring-2 hover:ring-green-200/60",
  },
  cloud: {
    bg: "bg-purple-50",
    border: "border-purple-200",
    ring: "hover:ring-2 hover:ring-purple-200/60",
  },
  database: {
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    ring: "hover:ring-2 hover:ring-yellow-200/60",
  },
  programmazione: {
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    ring: "hover:ring-2 hover:ring-indigo-200/60",
  },
  virtualizzazione: {
    bg: "bg-orange-50",
    border: "border-orange-200",
    ring: "hover:ring-2 hover:ring-orange-200/60",
  },
  ai: {
    bg: "bg-cyan-50",
    border: "border-cyan-200",
    ring: "hover:ring-2 hover:ring-cyan-200/60",
  },
    management: {
    bg: "bg-slate-50",
    border: "border-slate-300",
    ring: "hover:ring-2 hover:ring-slate-300/60",

    },
  "data-analytics": {
    bg: "bg-teal-50",
    border: "border-teal-200",
    ring: "hover:ring-2 hover:ring-teal-200/60",
  },
  "business-applications": {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    ring: "hover:ring-2 hover:ring-emerald-200/60",
  },
  "sistemi-operativi": {
    bg: "bg-amber-50",
    border: "border-amber-200",
    ring: "hover:ring-2 hover:ring-amber-200/60",
  },
  foundations: {
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    ring: "hover:ring-2 hover:ring-indigo-200/60",
  },
  "industrial-automation": {
    bg: "bg-stone-50",
    border: "border-stone-300",
    ring: "hover:ring-2 hover:ring-stone-300/60",
  },
} as const;

export type HomeStats = {
  questions: number;
  topics: number;
  certifications: number;
};

type Props = {
  lang?: Locale;
  isLoggedIn?: boolean;
  stats?: HomeStats;
  /** Server-computed: true only once PLC Fundamentals is launched (see lib/industrial-automation). */
  showIndustrialAutomation?: boolean;
  /** Lista leggera per il finder mobile (server-side). null/assente = solo chip. */
  finderCerts?: FinderCert[] | null;
  updates?: ReadonlyArray<ActiveContentBadge>;
};

export default function Home({
  lang,
  isLoggedIn = false,
  stats,
  showIndustrialAutomation = false,
  finderCerts = null,
  updates = [],
}: Props) {
  const safeLang: Locale =
    lang === "it" || lang === "en" || lang === "fr" || lang === "es"
      ? lang
      : "en";

  const allCategories: Array<{
    key: Exclude<CategoryKey, "default">;
    icon: React.ReactNode;
    title: string;
    desc: string;
  }> = [
    {
      key: "base",
      icon: <BrainCircuit size={20} aria-hidden="true" />,
      title: L({ it: "Base", en: "Basic", fr: "Bases", es: "Básico" }, safeLang),
      desc: L(
        {
          it: "Competenze digitali di base e alfabetizzazione informatica.",
          en: "Basic digital and computer literacy skills.",
          fr: "Compétences numériques de base et culture informatique.",
          es: "Competencias digitales básicas y alfabetización informatica.",
        },
        safeLang
      ),
    },
    {
      key: "sicurezza",
      icon: <LockKeyhole size={20} aria-hidden="true" />,
      title: L(
        { it: "Sicurezza", en: "Security", fr: "Sécurité", es: "Seguridad" },
        safeLang
      ),
      desc: L(
        {
          it: "Protezione dei dati, minacce informatiche e prevenzione.",
          en: "Data protection, cyber threats and prevention.",
          fr: "Protection des données, menaces et prévention.",
          es: "Protección de datos, amenazas cibernéticas y prevención.",
        },
        safeLang
      ),
    },
    {
      key: "reti",
      icon: <Network size={20} aria-hidden="true" />,
      title: L(
        { it: "Reti", en: "Networking", fr: "Réseaux", es: "Redes" },
        safeLang
      ),
      desc: L(
        {
          it: "Fondamenti di reti, protocolli e infrastrutture.",
          en: "Networking fundamentals, protocols and infrastructure.",
          fr: "Bases des réseaux, protocoles et infrastructures.",
          es: "Fundamentos de redes, protocolos e infraestructuras.",
        },
        safeLang
      ),
    },
    {
      key: "ai",
      icon: <Cpu size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Intelligenza Artificiale",
          en: "Artificial Intelligence",
          fr: "Intelligence Artificielle",
          es: "Inteligencia Artificial",
        },
        safeLang
      ),
      desc: L(
        {
          it: "Concetti base di AI, machine learning e applicazioni.",
          en: "Basics of AI, machine learning and applications.",
          fr: "Bases de l'IA, apprentissage automatique et applications.",
          es: "Conceptos básicos de IA, aprendizaje automático y aplicaciones.",
        },
        safeLang
      ),
    },
    {
      key: "cloud",
      icon: <Cloud size={20} aria-hidden="true" />,
      title: "Cloud",
      desc: L(
        {
          it: "Servizi cloud, modelli di distribuzione e sicurezza.",
          en: "Cloud services, deployment models and security.",
          fr: "Services cloud, modèles de déploiement et sécurité.",
          es: "Servicios en la nube, modelos de implementación y seguridad.",
        },
        safeLang
      ),
    },
    {
      key: "database",
      icon: <Database size={20} aria-hidden="true" />,
      title: "Database",
      desc: L(
        {
          it: "Modellazione, interrogazione e gestione dei dati.",
          en: "Modeling, querying and managing data.",
          fr: "Modélisation, requêtes et gestion des données.",
          es: "Modelado, consultas y gestión de datos.",
        },
        safeLang
      ),
    },
    {
      key: "programmazione",
      icon: <Code size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Programmazione",
          en: "Programming",
          fr: "Programmation",
          es: "Programación",
        },
        safeLang
      ),
      desc: L(
        {
          it: "Logica di programmazione e linguaggi moderni.",
          en: "Programming logic and modern languages.",
          fr: "Logique de programmation et langages modernes.",
          es: "Lógica de programación y lenguajes modernos.",
        },
        safeLang
      ),
    },
    {
      key: "virtualizzazione",
      icon: <Layers size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Virtualizzazione",
          en: "Virtualization",
          fr: "Virtualisation",
          es: "Virtualización",
        },
        safeLang
      ),
      desc: L(
        {
          it: "Tecnologie di virtualizzazione e ambienti cloud-native.",
          en: "Virtualization technologies and cloud-native environments.",
          fr: "Technologies de virtualisation et environnements cloud-native.",
          es: "Tecnologías de virtualización y entornos cloud-native.",
        },
        safeLang
      ),
    },
        {
      key: "management",
      icon: <BriefcaseBusiness size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Management",
          en: "Management",
          fr: "Management",
          es: "Management",
        },
        safeLang
      ),
      desc: L(
        {
          it: "Project management, leadership, Agile e organizzazione aziendale.",
          en: "Project management, leadership, Agile and business organization.",
          fr: "Gestion de projet, leadership, Agile et organisation d’entreprise.",
          es: "Gestión de proyectos, liderazgo, Agile y organización empresarial.",
        },
        safeLang
      ),
    },
    {
      key: "business-applications",
      icon: <Boxes size={20} aria-hidden="true" />,
      title: "Business Applications",
      desc: L(
        {
          it: "ERP, CRM, finanza, HR, analytics e processi aziendali.",
          en: "ERP, CRM, finance, HR, analytics and business processes.",
          fr: "ERP, CRM, finance, RH, analytique et processus métier.",
          es: "ERP, CRM, finanzas, RR. HH., analítica y procesos empresariales.",
        },
        safeLang
      ),
    },
    {
  key: "data-analytics",
  icon: <BarChart3 size={20} aria-hidden="true" />,
  title: L(
    {
      it: "Data & Analytics",
      en: "Data & Analytics",
      fr: "Data & Analytics",
      es: "Datos y Analítica",
    },
    safeLang
  ),
  desc: L(
    {
      it: "Power BI, SQL, dashboard, KPI, analisi dati e business intelligence.",
      en: "Power BI, SQL, dashboards, KPI, data analysis and business intelligence.",
      fr: "Power BI, SQL, tableaux de bord, KPI et analyse de données.",
      es: "Power BI, SQL, dashboards, KPI y análisis de datos.",
    },
    safeLang
  ),
},
    {
      key: "sistemi-operativi",
      icon: <MonitorCog size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Sistemi Operativi",
          en: "Operating Systems",
          fr: "Systèmes d’exploitation",
          es: "Sistemas Operativos",
        },
        safeLang
      ),
      desc: L(
        {
          it: "Windows Server, Linux e supporto dei dispositivi Apple.",
          en: "Windows Server, Linux and Apple device support.",
          fr: "Windows Server, Linux et assistance des appareils Apple.",
          es: "Windows Server, Linux y soporte para dispositivos Apple.",
        },
        safeLang
      ),
    },
    {
      key: "industrial-automation",
      icon: <Factory size={20} aria-hidden="true" />,
      title: L(
        {
          it: "Automazione industriale",
          en: "Industrial Automation",
          fr: "Automatisation industrielle",
          es: "Automatización industrial",
        },
        safeLang
      ),
      desc: L(
        {
          it: "PLC Fundamentals: sicurezza, cablaggio, ladder, HMI e reti industriali.",
          en: "PLC Fundamentals: safety, wiring, ladder logic, HMI and industrial networks.",
          fr: "Automates, sécurité, câblage, ladder, IHM et réseaux industriels.",
          es: "PLC, seguridad, cableado, ladder, HMI y redes industriales.",
        },
        safeLang
      ),
    },
  ];

  // Chip categoria del finder mobile: ordine per rilevanza, solo categorie pubbliche.
  const categoryTitle = new Map<string, string>(allCategories.map((c) => [c.key, c.title]));
  categoryTitle.set("foundations", "Foundations");
  const finderCategoryKeys: Array<Exclude<CategoryKey, "default">> = [
    "sicurezza", "reti", "cloud", "ai", "programmazione", "database", "sistemi-operativi",
    "data-analytics", "virtualizzazione", "management", "business-applications", "base", "foundations",
    ...(showIndustrialAutomation ? (["industrial-automation"] as const) : []),
  ];
  const finderCategories: FinderCategory[] = finderCategoryKeys.map((key) => ({
    key,
    title: categoryTitle.get(key) ?? key,
    href: categoryPath(safeLang, key),
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 md:py-6 overflow-x-hidden min-h-[100dvh]">
      <ChristmasBanner lang={(lang ?? "en") as Locale} />
      <EndOfYearBanner lang={(lang ?? "en") as Locale} />
      <NewYearBanner lang={(lang ?? "en") as Locale} />
      {/* HERO
          Mobile: flex-col con `order` (H1 → CTA → metriche → finder → testo descrittivo), così il
          finder compare nel primo viewport. Da md in su è un normale blocco: stesso ordine DOM
          e stesso aspetto di prima. Nessun testo viene rimosso o nascosto con display:none. */}
      <header className="flex flex-col text-center max-w-3xl mx-auto md:block">
        <div className="hidden justify-center mb-3 md:flex">
          <Image
            src={logo}
            alt="CertifyQuiz"
            width={40}
            height={40}
            className="h-9 w-auto"
            loading="eager"
          />
        </div>

        <h1 className="max-md:order-1 text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-slate-800 leading-tight">
          {L(
            {
              it: "Quiz e simulazioni per le certificazioni IT",
              en: "Practice Quizzes and Exam Simulations for IT Certifications",
              fr: "Quiz et simulations d'examen pour les certifications IT",
              es: "Tests y simulacros de examen para certificaciones IT",
            },
            safeLang
          )}
        </h1>

        <p className="max-md:order-2 mt-2 text-base font-medium text-slate-700 sm:mt-3 sm:text-lg md:text-xl">
          {L(
            {
              it: "Preparati con metodo. Metti alla prova le tue competenze.",
              en: "Prepare with a plan. Put your skills to the test.",
              fr: "Préparez-vous avec méthode. Testez vos compétences.",
              es: "Prepárate con método. Pon a prueba tus habilidades.",
            },
            safeLang
          )}
        </p>

        <p className="max-md:order-7 mt-4 text-sm md:mt-3 md:text-base text-slate-600">
          {L(
            {
              it: "Scegli una certificazione, individua le lacune e allenati sugli argomenti da migliorare.",
              en: "Choose a certification, find your gaps and practice the topics you need to improve.",
              fr: "Choisissez une certification, repérez vos lacunes et travaillez les sujets à améliorer.",
              es: "Elige una certificación, identifica tus lagunas y practica los temas que necesitas mejorar.",
            },
            safeLang
          )}
        </p>

        {/* Metriche: lette lato server (home-stats, cache 1h) → presenti nell'HTML iniziale.
            Il <p> c'è sempre, con altezza minima, così il fallback client non sposta nulla. */}
        <p className="max-md:order-5 mt-2.5 min-h-7 text-xs sm:mt-4 md:text-sm text-slate-600">
          {stats &&
            L(
              {
                it: `${stats.questions.toLocaleString("it-IT")} domande • ${stats.topics.toLocaleString(
                  "it-IT"
                )} topic • ${stats.certifications.toLocaleString("it-IT")} certificazioni`,
                en: `${stats.questions.toLocaleString("en-US")} questions • ${stats.topics.toLocaleString(
                  "en-US"
                )} topics • ${stats.certifications.toLocaleString("en-US")} certifications`,
                fr: `${stats.questions.toLocaleString("fr-FR")} questions • ${stats.topics.toLocaleString(
                  "fr-FR"
                )} sujets • ${stats.certifications.toLocaleString("fr-FR")} certifications`,
                es: `${stats.questions.toLocaleString("es-ES")} preguntas • ${stats.topics.toLocaleString(
                  "es-ES"
                )} temas • ${stats.certifications.toLocaleString("es-ES")} certificaciones`,
              },
              safeLang
            )}
        </p>

        <div className="max-md:order-3 mt-3 flex flex-col sm:flex-row justify-center gap-2 sm:mt-4 sm:gap-3">
          <Link
            href={`/${safeLang}/quiz-home`}
            onClick={() => trackEvent("homepage_primary_cta_clicked", {
              language: safeLang,
              user_state: isLoggedIn ? "free" : "anonymous",
              source_page: "homepage",
              content_type: "quiz_catalog",
            })}
            className="inline-flex justify-center bg-blue-600 text-white font-bold px-6 py-3 rounded-xl shadow-md hover:bg-blue-700 transition-transform hover:scale-[1.02]"
          >
            {L(
              {
                it: "Inizia a esercitarti gratis",
                en: "Start practicing free",
                fr: "Entraînez-vous gratuitement",
                es: "Empieza a practicar gratis",
              },
              safeLang
            )}
          </Link>

          {/* Su mobile lo sostituisce il finder (stessa destinazione, più diretto). */}
          {!isLoggedIn && (
            <Link
              href={certificationsPath(safeLang)}
              className="max-md:hidden inline-flex justify-center items-center rounded-xl border px-6 py-3 font-bold hover:bg-neutral-50 transition"
            >
              {L(
                {
                  it: "Esplora le certificazioni",
                  en: "Browse certifications",
                  fr: "Explorer les certifications",
                  es: "Explorar certificaciones",
                },
                safeLang
              )}
            </Link>
          )}
        </div>

        <p className="max-md:order-4 mt-2 text-sm text-neutral-600 sm:mt-3">
          {L(
            {
              it: "Inizia gratis. Le spiegazioni ti aiutano a capire gli errori; si applicano i limiti del piano gratuito.",
              en: "Start free. Explanations help you understand mistakes; free plan limits apply.",
              fr: "Commencez gratuitement. Comprenez vos erreurs grâce aux explications, dans les limites de l’offre gratuite.",
              es: "Empieza gratis. Comprende tus errores con explicaciones; se aplican los límites del plan gratuito.",
            },
            safeLang
          )}
        </p>

        <div className="max-md:order-6">
          <MobileCertFinder lang={safeLang} certs={finderCerts} categories={finderCategories} />
        </div>
      </header>

      <RecentUpdatesStrip lang={safeLang} updates={updates} className="mx-auto mt-3 w-full max-w-6xl justify-center" />

      {HOME_GEO_ENABLED && <GeoRecommendations lang={safeLang} />}

      {/* Preparation tools precede motivation. Finder stays inside the compact mobile hero. */}
      <div className="flex flex-col">
        <div className="md:order-1">
          <ResourceTypesSection lang={safeLang} />
        </div>

        <div className="md:order-2">
          <AssessmentEntrySection lang={safeLang} />
        </div>

        <div className="md:order-4">
          <BrandLineBand lang={safeLang} />
        </div>

        <div className="md:order-3">
          <MethodSection lang={safeLang} />
        </div>

        <div className="md:order-5">
          <NextChapterSection lang={safeLang} />
        </div>

        {/* PATH BOX — guida l’utente che non sa da dove iniziare */}
        <div className="md:order-6">
          <PathBox lang={safeLang} />
        </div>

        <div className="md:order-7">
          <HomeFeatureCarousel lang={safeLang} />
        </div>

        <div className="md:order-8">
      {/* BLOG SECTION — spostata più in alto e resa più visibile */}
      <section className="mt-5 md:mt-6 max-w-5xl mx-auto" aria-label="Blog">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="text-[11px] font-semibold text-blue-700 uppercase tracking-wide">
                📝{" "}
                {L(
                  {
                    it: "Dal blog",
                    en: "From the blog",
                    fr: "Depuis le blog",
                    es: "Del blog",
                  },
                  safeLang
                )}
              </div>

              <h2 className="text-lg md:text-xl font-extrabold text-slate-800">
                {L(
                  {
                    it: "Guide e articoli per imparare meglio",
                    en: "Guides and articles to learn faster",
                    fr: "Guides et articles pour mieux apprendre",
                    es: "Guías y artículos para aprender mejor",
                  },
                  safeLang
                )}
              </h2>

              <p className="text-xs md:text-sm text-slate-600 mt-1">
                {L(
                  {
                    it: "Approfondimenti pratici collegati ai topic e alle certificazioni del sito.",
                    en: "Practical articles connected to your certification topics and quiz paths.",
                    fr: "Articles pratiques liés aux sujets et parcours de certification du site.",
                    es: "Artículos prácticos conectados con los temas y rutas de certificación del sitio.",
                  },
                  safeLang
                )}
              </p>
            </div>

            <Link
              href={withLang(safeLang, "/blog")}
              className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              {L(
                {
                  it: "Vedi tutti →",
                  en: "See all →",
                  fr: "Voir tout →",
                  es: "Ver todos →",
                },
                safeLang
              )}
            </Link>
          </div>

          <BlogTeaser
  lang={safeLang}
  variant="home"
  limit={2}
/>
        </div>
      </section>

        </div>

        <div className="md:order-9">
     {/* CATEGORIE */}
<section className="mt-5 md:mt-6" aria-label="Categories">
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
    {allCategories
      .filter(
  (cat) =>
    cat.key !== "management" &&
    cat.key !== "business-applications" &&
    cat.key !== "data-analytics" &&
    cat.key !== "sistemi-operativi" &&
    cat.key !== "industrial-automation"
)
      .map((cat) => {
        const ui = CATEGORY_UI[cat.key];

        return (
          <Link
            key={cat.key}
            href={categoryPath(safeLang, cat.key)}
            className={`transition p-3 rounded-xl shadow border ${ui.bg} ${ui.border} ${ui.ring} text-left`}
          >
            <div className="flex items-center gap-2 text-slate-800 font-bold mb-1">
              {cat.icon}
              <span className="text-sm leading-tight">{cat.title}</span>
            </div>

            <div className="text-xs text-slate-600 leading-tight line-clamp-2">
              {cat.desc}
            </div>
          </Link>
        );
      })}
  </div>

  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
  {allCategories
    .filter(
      (cat) =>
        cat.key === "management" ||
        cat.key === "business-applications" ||
        cat.key === "data-analytics" ||
        cat.key === "sistemi-operativi" ||
        (cat.key === "industrial-automation" && showIndustrialAutomation)
    )
    .map((cat) => {
      const ui = CATEGORY_UI[cat.key];

      return (
  <Link
    key={cat.key}
    href={categoryPath(safeLang, cat.key)}
    className={`${cat.key === "industrial-automation" ? "col-span-full order-last" : ""} flex items-center justify-between gap-4 transition p-4 rounded-xl shadow border ${ui.bg} ${ui.border} ${ui.ring} text-left`}
  >
    <div className="flex items-center gap-3">
      <div className="shrink-0 text-slate-800">{cat.icon}</div>

      <div>
        <div className="text-sm font-bold text-slate-800">
          {cat.title}
        </div>

        <div className="text-xs text-slate-600 leading-tight">
          {cat.desc}
        </div>
      </div>
    </div>

    <span className="hidden sm:inline text-xs font-semibold text-slate-600">
      {cat.key === "management"
        ? L(
            {
              it: "Project manager, Agile, leadership →",
              en: "Project managers, Agile, leadership →",
              fr: "Gestion de projet, Agile, leadership →",
              es: "Gestión de proyectos, Agile, liderazgo →",
            },
            safeLang
          )
        : cat.key === "business-applications"
        ? L(
            {
              it: "ERP, CRM, HR e analytics →",
              en: "ERP, CRM, HR and analytics →",
              fr: "ERP, CRM, RH et analytique →",
              es: "ERP, CRM, RR. HH. y analítica →",
            },
            safeLang
          )
        : cat.key === "data-analytics"
        ? L(
            {
              it: "Power BI, SQL, KPI, dashboard →",
              en: "Power BI, SQL, KPI, dashboards →",
              fr: "Power BI, SQL, KPI, dashboards →",
              es: "Power BI, SQL, KPI, dashboards →",
            },
            safeLang
          )
        : cat.key === "industrial-automation"
        ? L(
            {
              it: "PLC, ladder, sicurezza, ricerca guasti →",
              en: "PLCs, ladder logic, safety, troubleshooting →",
              fr: "Automates, ladder, sécurité, diagnostic →",
              es: "PLC, ladder, seguridad, diagnóstico →",
            },
            safeLang
          )
        : L(
            {
              it: "Windows Server, Linux, Apple →",
              en: "Windows Server, Linux, Apple →",
              fr: "Windows Server, Linux, Apple →",
              es: "Windows Server, Linux, Apple →",
            },
            safeLang
          )}
    </span>
  </Link>
);
    })}
    {!showIndustrialAutomation && (safeLang === "it" || safeLang === "en") && (
      <div className="col-span-full order-last rounded-xl border border-indigo-200 bg-indigo-50 p-4 shadow">
        <div className="flex items-center gap-3">
          <Factory size={20} aria-hidden="true" className="shrink-0 text-slate-800" />
          <div>
            <div className="text-sm font-bold text-slate-800">Industrial Automation</div>
            <div className="mt-1 text-sm font-semibold text-indigo-800">
              PLC Fundamentals · {safeLang === "it" ? "In preparazione" : "Coming soon"}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {safeLang === "it"
                ? "Percorso formativo su PLC, sicurezza, cablaggio, ladder, HMI e reti industriali."
                : "Training in PLCs, safety, wiring, ladder logic, HMI and industrial networks."}
            </p>
          </div>
        </div>
      </div>
    )}
    </div>
{/* FOUNDATIONS */}
<Link
  href={categoryPath(safeLang, "foundations")}
  className="mt-4 block w-full rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 p-5 shadow-sm hover:ring-2 hover:ring-indigo-200/60 transition"
>
  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
    <div className="max-w-3xl">
      <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
        {L(
          {
            it: "GRATIS • CERTIFYQUIZ",
            en: "FREE • CERTIFYQUIZ",
            fr: "GRATUIT • CERTIFYQUIZ",
            es: "GRATIS • CERTIFYQUIZ",
          },
          safeLang
        )}
      </div>

      <h3 className="mt-1 text-xl font-extrabold text-slate-800">
        🚀 Foundations by CertifyQuiz
      </h3>

      <p className="mt-2 text-sm text-slate-600">
        {L(
          {
            it: "Parti dalle basi con le certificazioni gratuite create da CertifyQuiz.",
            en: "Start with free beginner certifications created by CertifyQuiz.",
            fr: "Commencez par les bases avec des certifications gratuites créées par CertifyQuiz.",
            es: "Empieza desde lo básico con certificaciones gratuitas creadas por CertifyQuiz.",
          },
          safeLang
        )}
      </p>
    </div>

    <span className="shrink-0 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
      {L(
        {
          it: "Esplora Foundations →",
          en: "Explore Foundations →",
          fr: "Explorer Foundations →",
          es: "Explorar Foundations →",
        },
        safeLang
      )}
    </span>
  </div>
</Link>
  <div className="text-center mt-5">
    <Link
      href={withLang(safeLang, "/quiz-suggeriti")}
      className="text-blue-600 font-semibold hover:underline text-sm"
    >
      ⭐{" "}
      {L(
        {
          it: "Prova i nostri migliori quiz →",
          en: "Try our best quizzes →",
          fr: "Essayez nos meilleurs quiz →",
          es: "Prueba nuestros mejores quizzes →",
        },
        safeLang
      )}
    </Link>
  </div>
</section>
        </div>
      </div>
    </div>
  );
}
