// src/components/QuizHome.tsx
"use client";

import Link from "next/link";
import {
  GraduationCap,
  Lock,
  Network,
  Cloud,
  Database,
  Code,
  Server,
  Cpu,
  BriefcaseBusiness,
  Building2,
  BarChart3,
  MonitorCog,
} from "lucide-react";

import QuizTitle from "@/components/QuizTitle";
import CategoryBox from "@/components/CategoryBox";
import BottomNavbar from "@/components/BottomNavbar";
import { ContentUpdateDot } from "@/components/certification/ContentUpdateBadge";
import { RECENT_UPDATES_HEADING, type ActiveContentBadge } from "@/lib/content-update-badges";


// Locale + builder dei path certificazioni (client-safe)
import type { Locale, CategoryKey } from "@/lib/paths";
import { categoryPath, certPath } from "@/lib/paths";

/* ---------- i18n helpers ---------- */
type I18nText = Partial<Record<Locale, string>>;
const getLabel = (d: I18nText, lang: Locale) =>
  d[lang] ?? d.it ?? d.en ?? d.fr ?? d.es ?? "";

/* ---------- Tipi per le certificazioni mostrate ---------- */
type CertItem = {
  name: string;
  link: string | null;
  comingSoon?: true;
  updateLabel?: string;
};

type CertificationNames = Record<CategoryKey, CertItem[]>;

export default function QuizHome({
  lang,
  updates = [],
}: {
  lang: Locale;
  /** Computed on the server (lib/content-update-badges.ts). */
  updates?: ReadonlyArray<ActiveContentBadge>;
}) {
  /* ---------- SLUG ufficiali (tutti con certPath) ---------- */

// ✅ base condivisa anche come fallback "default"
const baseCerts = [
  { name: "EIPASS 7 Moduli User", link: certPath(lang, "eipass") },
  ...(lang === "it" ? [{ name: "EIPASS Standard", link: certPath("it", "eipass-standard") }] : []),
  { name: "ECDL", link: certPath(lang, "icdl") },
  { name: "PEKIT", link: certPath(lang, "pekit") },
  { name: "ITIL 4 Foundation", link: certPath(lang, "itil-4-foundation") },
  { name: "A+", link: certPath(lang, "comptia-a-plus") },
  { name: "CompTIA Tech+ (ex ITF+)", link: certPath(lang, "comptia-itf-plus") },

]; // ✅ niente "as const"

const certificationNames: CertificationNames = {
  // ✅ richiesto perché CategoryKey include "default"
  default: baseCerts,

  base: baseCerts,

  "business-applications": [
    { name: "SAP S/4HANA Financial Accounting", link: certPath(lang, "sap-s4hana-financial-accounting") },
    { name: "SAP S/4HANA Sourcing and Procurement", link: certPath(lang, "sap-s4hana-sourcing-procurement") },
    { name: "SAP S/4HANA Sales", link: certPath(lang, "sap-s4hana-sales") },
  ],

    management: [
    { name: "PMP", link: certPath(lang, "pmp") },
    { name: "ITIL 4 Foundation", link: certPath(lang, "itil-4-foundation") },
    { name: "PSM I Scrum Master", link: certPath(lang, "psm-i") },
  ],

  sicurezza: [
    { name: "Security+", link: certPath(lang, "security-plus") },
    { name: "PenTest+", link: certPath(lang, "pentest-plus") },
    { name: "CEH", link: certPath(lang, "ceh") },
    { name: "CISSP", link: certPath(lang, "cissp") },
    { name: "ISC2 CC", link: certPath(lang, "isc2-cc") },
    { name: "CCST Cybersecurity", link: certPath(lang, "cisco-ccst-cybersecurity") },

  ],

  reti: [
  { name: "Network+", link: certPath(lang, "network-plus") },
  { name: "CCNA", link: certPath(lang, "ccna") },
  { name: "CCNP Enterprise", link: certPath(lang, "ccnp-enterprise") },
  { name: "JNCIE", link: certPath(lang, "jncie") },
  { name: "CCST Networking", link: certPath(lang, "cisco-ccst-networking") },
  { name: "F5-CTS", link: certPath(lang, "f5") },
],

cloud: [
  { name: "AWS Cloud Practitioner", link: certPath(lang, "aws-cloud-practitioner") },
  { name: "AWS AI Practitioner", link: certPath(lang, "aws-ai-practitioner") },
  { name: "Azure", link: certPath(lang, "microsoft-azure-fundamentals") },
  { name: "Google Cloud", link: certPath(lang, "google-cloud") },
  { name: "Google Cloud Digital Leader", link: certPath(lang, "google-cloud-digital-leader") },
  { name: "Kubernetes KCNA", link: certPath(lang, "kcna-kubernetes-cloud-native") },
  { name: "CompTIA Cloud+", link: certPath(lang, "comptia-cloud-plus") },
  { name: "IBM Cloud v5", link: certPath(lang, "ibm-cloud-v5") },
  { name: "AWS Solutions Architect", link: certPath(lang, "aws-solutions-architect") },
],

  database: [
    { name: "Microsoft SQL Server", link: certPath(lang, "microsoft-sql-server") },
    { name: "Oracle", link: certPath(lang, "oracle-database-sql") },
    { name: "MySQL", link: certPath(lang, "mysql") },
    { name: "MongoDB", link: certPath(lang, "mongodb-developer") },
  ],

  programmazione: [
    { name: "Java SE", link: certPath(lang, "java-se") },
    { name: "Python", link: certPath(lang, "python-developer") },
    { name: "JavaScript", link: certPath(lang, "javascript-developer") },
    { name: "C#", link: certPath(lang, "csharp") },
  ],

  virtualizzazione: [
    { name: "VMware VCP", link: certPath(lang, "vmware-vcp") },
    { name: "Microsoft Virtualization", link: certPath(lang, "microsoft-virtualization") },
  ],

 ai: [
  { name: "AI Foundations", link: certPath(lang, "ai-foundations") },
  { name: "Microsoft AI Fundamentals", link: certPath(lang, "microsoft-ai") },

  {
    name: "Microsoft Azure AI-103 AI Apps and Agents Developer",
    link: certPath(lang, "azure-ai-102-ai-engineer-associate"),
  },

  { name: "AWS AI Practitioner", link: certPath(lang, "aws-ai-practitioner") },
  { name: "NVIDIA Generative AI & LLMs", link: certPath(lang, "nvidia-generative-ai-llm") },
  { name: "Google TensorFlow Developer", link: certPath(lang, "tensorflow") },
],

"data-analytics": [
  {
    name: "Data Analytics Foundations",
    link: certPath(lang, "data-analytics-foundations"),
  },
  {
    name: "Microsoft PL-300 Power BI Data Analyst",
    link: certPath(lang, "pl-300-power-bi-data-analyst"),
  },
  {
    name: "Microsoft DP-900 Azure Data Fundamentals",
    link: certPath(lang, "dp-900-azure-data-fundamentals"),
  },

],
foundations: [
  { name: "AI Foundations", link: certPath(lang, "ai-foundations") },
  { name: "Networking Foundations", link: certPath(lang, "networking-foundations") },
  { name: "Cloud Foundations", link: certPath(lang, "cloud-foundations") },
  { name: "Cybersecurity Foundations", link: certPath(lang, "cybersecurity-foundations") },
  { name: "Database Foundations", link: certPath(lang, "database-foundations") },
  { name: "Programming Foundations", link: certPath(lang, "programming-foundations") },
  { name: "Virtualization Foundations", link: certPath(lang, "virtualization-foundations") },
  { name: "Project Management Foundations", link: certPath(lang, "project-management-foundations") },
  { name: "Data Analytics Foundations", link: certPath(lang, "data-analytics-foundations") },
],
"sistemi-operativi": [
  { name: "AZ-802", link: certPath(lang, "az-802") },
  { name: "LFS101", link: certPath(lang, "lfs101") },
  { name: "Apple Device Support", link: certPath(lang, "apple-device-support") },
],
// Industrial Automation: intentionally empty while PLC Fundamentals is planned; this map
// also feeds the flat search list, so nothing may be listed here before launch.
"industrial-automation": [],
};

  /* ---------- Aggiornamenti recenti: puntino sui chip delle certificazioni ---------- */
  const updateByHref = new Map(updates.map((u) => [certPath(lang, u.slug), u.label]));
  for (const list of Object.values(certificationNames)) {
    for (let i = 0; i < list.length; i++) {
      const label = list[i].link ? updateByHref.get(list[i].link as string) : undefined;
      if (label) list[i] = { ...list[i], updateLabel: label };
    }
  }

  /* ---------- UI ---------- */
  const quizCategories: Array<{
    key: CategoryKey;
    categoryKey: CategoryKey;
    name: string;
    description: string;
    color: "red" | "rose" | "green" | "purple" | "yellow" | "indigo" | "orange" | "cyan" | "blue" | "teal";
    icon: React.ReactNode;
    certifications: CertItem[];
  }> = [
    {
      key: "base",
      categoryKey: "base",
      name: getLabel({ it: "Base", en: "Fundamentals", es: "Básico", fr: "Base" }, lang),
      description: getLabel(
        {
          it: "Concetti base di informatica e hardware.",
          en: "Basic IT and hardware concepts.",
          es: "Conceptos básicos de informática y hardware.",
          fr: "Notions de base en informatique et matériel.",
        },
        lang
      ),
      color: "blue",
      icon: <GraduationCap size={30} />,
      certifications: certificationNames.base,
    },
    {
      key: "sicurezza",
      categoryKey: "sicurezza",
      name: getLabel({ it: "Sicurezza", en: "Security", es: "Seguridad", fr: "Sécurité" }, lang),
      description: getLabel(
        {
          it: "Fondamenti di sicurezza informatica.",
          en: "Cybersecurity fundamentals.",
          es: "Fundamentos de ciberseguridad.",
          fr: "Principes de cybersécurité.",
        },
        lang
      ),
      color: "rose",
      icon: <Lock size={30} />,
      certifications: certificationNames.sicurezza,
    },
    {
      key: "reti",
      categoryKey: "reti",
      name: getLabel({ it: "Reti", en: "Networking", es: "Redes", fr: "Réseaux" }, lang),
      description: getLabel(
        {
          it: "Protocolli e infrastrutture di rete.",
          en: "Network protocols and infrastructure.",
          es: "Protocolos e infraestructura de red.",
          fr: "Protocoles et infrastructure réseau.",
        },
        lang
      ),
      color: "green",
      icon: <Network size={30} />,
      certifications: certificationNames.reti,
    },
    {
      key: "cloud",
      categoryKey: "cloud",
      name: getLabel({ it: "Cloud", en: "Cloud", es: "Nube", fr: "Cloud" }, lang),
      description: getLabel(
        {
          it: "Servizi e architetture cloud.",
          en: "Cloud services and architectures.",
          es: "Servicios y arquitecturas cloud.",
          fr: "Services et architectures cloud.",
        },
        lang
      ),
      color: "purple",
      icon: <Cloud size={30} />,
      certifications: certificationNames.cloud,
    },
    {
      key: "database",
      categoryKey: "database",
      name: getLabel({ it: "Database", en: "Database", es: "Base de datos", fr: "Base de données" }, lang),
      description: getLabel(
        {
          it: "Progettazione e gestione dei database.",
          en: "Database design and management.",
          es: "Diseño y gestión de bases de datos.",
          fr: "Conception et gestion de bases de données.",
        },
        lang
      ),
      color: "yellow",
      icon: <Database size={30} />,
      certifications: certificationNames.database,
    },
    {
      key: "programmazione",
      categoryKey: "programmazione",
      name: getLabel(
        { it: "Programmazione", en: "Programming", es: "Programación", fr: "Programmation" },
        lang
      ),
      description: getLabel(
        {
          it: "Linguaggi e sviluppo software.",
          en: "Languages and software development.",
          es: "Lenguajes y desarrollo de software.",
          fr: "Langages et développement logiciel.",
        },
        lang
      ),
      color: "teal",
      icon: <Code size={30} />,
      certifications: certificationNames.programmazione,
    },
    {
      key: "virtualizzazione",
      categoryKey: "virtualizzazione",
      name: getLabel(
        { it: "Virtualizzazione", en: "Virtualization", es: "Virtualización", fr: "Virtualisation" },
        lang
      ),
      description: getLabel(
        {
          it: "Tecnologie di virtualizzazione.",
          en: "Virtualization technologies.",
          es: "Tecnologías de virtualización.",
          fr: "Technologies de virtualisation.",
        },
        lang
      ),
      color: "orange",
      icon: <Server size={30} />,
      certifications: certificationNames.virtualizzazione,
    },
    {
      key: "ai",
categoryKey: "ai",
name: getLabel(
  {
    it: "Intelligenza Artificiale",
    en: "Artificial Intelligence",
    es: "Inteligencia Artificial",
    fr: "Intelligence Artificielle",
  },
  lang
),

      description: getLabel(
        {
          it: "Machine learning e AI applicata.",
          en: "Machine learning and applied AI.",
          es: "Aprendizaje automático e IA aplicada.",
          fr: "Apprentissage automatique et IA appliquée.",
        },
        lang
      ),
      color: "cyan",
      icon: <Cpu size={30} />,
      certifications: certificationNames.ai,
    },
  ];

  return (
    <div className="min-h-svh
 bg-gray-100 text-gray-900 flex flex-col">
      <main className="flex-1 overflow-y-auto px-3 pt-2 pb-15.5">
        <QuizTitle lang={lang} />

        {updates.length > 0 && (
          <section
            aria-label={RECENT_UPDATES_HEADING[lang]}
            data-testid="recent-content-updates"
            className="mx-auto max-w-345 mb-3 flex flex-wrap items-center gap-2 text-xs"
          >
            <p className="font-semibold text-slate-600">{RECENT_UPDATES_HEADING[lang]}</p>
            <ul className="contents">
              {updates.slice(0, 3).map((u) => (
                <li key={u.slug} className="max-w-full">
                  <Link
                    href={certPath(lang, u.slug)}
                    prefetch={false}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-800 hover:bg-emerald-100"
                  >
                    <ContentUpdateDot />
                    <span>
                      <strong className="font-semibold">{u.name}</strong> · {u.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Percorsi gratuiti in evidenza prima delle categorie */}
        <Link
          href={categoryPath(lang, "foundations")}
          className="mx-auto max-w-345 mb-4 block rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 p-4 shadow-sm transition hover:ring-2 hover:ring-indigo-200/60"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                {getLabel(
                  {
                    it: "GRATIS • CERTIFYQUIZ",
                    en: "FREE • CERTIFYQUIZ",
                    fr: "GRATUIT • CERTIFYQUIZ",
                    es: "GRATIS • CERTIFYQUIZ",
                  },
                  lang
                )}
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-slate-800">
                🚀 Foundations by CertifyQuiz
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {getLabel(
                  {
                    it: "Parti dalle basi con le certificazioni gratuite create da CertifyQuiz.",
                    en: "Start with free beginner certifications created by CertifyQuiz.",
                    fr: "Commencez par les bases avec les certifications gratuites de CertifyQuiz.",
                    es: "Empieza desde lo básico con certificaciones gratuitas de CertifyQuiz.",
                  },
                  lang
                )}
              </p>
            </div>
            <span className="shrink-0 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white sm:self-auto">
              {getLabel(
                {
                  it: "Esplora Fondamenti →",
                  en: "Explore Foundations →",
                  fr: "Explorer Foundations →",
                  es: "Explorar Foundations →",
                },
                lang
              )}
            </span>
          </div>
        </Link>

               {/* Griglia categorie: box compatti + id per anchor (#base, #sicurezza, ...) */}
        <div
          className="
            mx-auto max-w-345
            grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4
            gap-3 mt-1
          "
        >
          {quizCategories.map((cat) => (
            <section key={cat.key} id={cat.key} className="h-55">
              <CategoryBox
                title={cat.name}
                icon={cat.icon}
                description={cat.description}
                categoryKey={cat.categoryKey}
                lang={lang}
                color={cat.color}
                certifications={cat.certifications}
                compact
                className="h-full"
              />
            </section>
          ))}
        </div>

          <div className="mt-4 flex justify-center">
  <a
    href="#management"
    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-800 transition"
  >
    <span>
      {getLabel(
        {
          it: "Scopri anche l’area Management",
          en: "Discover the Management area",
          fr: "Découvrez aussi l’espace Management",
          es: "Descubre también el área Management",
        },
        lang
      )}
    </span>

    <span className="animate-bounce">↓</span>
  </a>
</div>

        {/* Management / Business Applications / Data Analytics / Sistemi Operativi */}
        <div
          className="
            mx-auto max-w-345
            grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4
            gap-3 mt-3
          "
        >
          <section id="management" className="h-64">
            <CategoryBox
              title={getLabel(
                {
                  it: "Management & Project Management",
                  en: "Management & Project Management",
                  es: "Gestión y Project Management",
                  fr: "Management & Gestion de Projet",
                },
                lang
              )}
              icon={<BriefcaseBusiness size={30} />}
              description={getLabel(
                {
                  it: "Project management, leadership, processi Agile, governance e organizzazione aziendale.",
                  en: "Project management, leadership, Agile processes, governance and business organization.",
                  es: "Gestión de proyectos, liderazgo, procesos Agile, gobernanza y organización empresarial.",
                  fr: "Gestion de projet, leadership, processus Agile, gouvernance et organisation d’entreprise.",
                },
                lang
              )}
              categoryKey="management"
              lang={lang}
              color="blue"
              certifications={certificationNames.management}
              compact
              className="h-full"
            />
          </section>

          <section id="business-applications" className="h-64">
            <CategoryBox
              title="Business Applications"
              icon={<Building2 size={30} />}
              description={getLabel(
                {
                  it: "Certificazioni SAP S/4HANA per i processi aziendali.",
                  en: "SAP S/4HANA certifications for business processes.",
                  es: "Certificaciones SAP S/4HANA para procesos empresariales.",
                  fr: "Certifications SAP S/4HANA pour les processus métier.",
                },
                lang
              )}
              categoryKey="business-applications"
              lang={lang}
              color="red"
              certifications={certificationNames["business-applications"]}
              compact
              className="h-full"
            />
          </section>

          <section id="data-analytics" className="h-64">
            <CategoryBox
              title="Data Analytics"
              icon={<BarChart3 size={30} />}
              description={getLabel(
                {
                  it: "Analisi dati, Power BI e data fundamentals.",
                  en: "Data analysis, Power BI and data fundamentals.",
                  es: "Análisis de datos, Power BI y fundamentos de datos.",
                  fr: "Analyse de données, Power BI et fondamentaux data.",
                },
                lang
              )}
              categoryKey="data-analytics"
              lang={lang}
              color="purple"
              certifications={certificationNames["data-analytics"]}
              compact
              className="h-full"
            />
          </section>

          <section id="sistemi-operativi" className="h-64">
            <CategoryBox
              title={getLabel(
                {
                  it: "Sistemi Operativi",
                  en: "Operating Systems",
                  es: "Sistemas Operativos",
                  fr: "Systèmes d’exploitation",
                },
                lang
              )}
              icon={<MonitorCog size={30} />}
              description={getLabel(
                {
                  it: "Windows Server, Linux e supporto dei dispositivi Apple.",
                  en: "Windows Server, Linux and Apple device support.",
                  es: "Windows Server, Linux y soporte para dispositivos Apple.",
                  fr: "Windows Server, Linux et assistance des appareils Apple.",
                },
                lang
              )}
              categoryKey="sistemi-operativi"
              lang={lang}
              color="indigo"
              certifications={certificationNames["sistemi-operativi"]}
              compact
              className="h-full"
            />
          </section>
        </div>

      </main>

      <BottomNavbar />
    </div>
  );
}
