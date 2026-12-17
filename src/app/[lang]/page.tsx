import HomeWithAuth from "@/components/home/HomeWithAuth";
import { getActiveContentBadges } from "@/lib/content-update-badges";
import { getContentUpdates } from "@/lib/server/content-updates";
import StructuredData from "@/components/StructuredData";
import type { Locale, Localized } from "@/lib/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { isIndustrialAutomationPublic } from "@/lib/industrial-automation";
import { getHomeFinderCerts, getHomeStats } from "@/lib/server/home-data";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(
  /\/+$/,
  ""
);

const ogLocale: Record<Locale, string> = {
  it: "it_IT",
  en: "en_US",
  fr: "fr_FR",
  es: "es_ES",
};

const getLabel = (dict: Partial<Record<Locale, string>>, lang: Locale): string =>
  dict[lang] ?? dict.it ?? dict.en ?? dict.fr ?? dict.es ?? "";

/* ─────────────── Helpers route per categoria ─────────────── */
const segByLang: Record<Locale, string> = {
  it: "categorie",
  en: "categories",
  fr: "categories",
  es: "categorias",
};

const categoryUrl = (lang: Locale, catKey: string) =>
  `${SITE}/${lang}/${segByLang[lang]}/${catKey}`;

/* ─────────────── Ordine & etichette categorie ─────────────── */
const categoriesOrder: ReadonlyArray<{ key: string; label: Localized<string> }> = [
  { key: "base", label: { it: "Base", en: "Basic", fr: "Bases", es: "Básico" } },
  {
    key: "sicurezza",
    label: { it: "Sicurezza", en: "Security", fr: "Sécurité", es: "Seguridad" },
  },
  { key: "reti", label: { it: "Reti", en: "Networking", fr: "Réseaux", es: "Redes" } },
  {
    key: "ai",
    label: {
      it: "Intelligenza Artificiale",
      en: "Artificial Intelligence",
      fr: "Intelligence Artificielle",
      es: "Inteligencia Artificial",
    },
  },
  { key: "cloud", label: { it: "Cloud", en: "Cloud", fr: "Cloud", es: "Nube" } },
  {
    key: "database",
    label: {
      it: "Database",
      en: "Databases",
      fr: "Bases de données",
      es: "Bases de datos",
    },
  },
  {
    key: "programmazione",
    label: {
      it: "Programmazione",
      en: "Programming",
      fr: "Programmation",
      es: "Programación",
    },
  },
  {
    key: "virtualizzazione",
    label: {
      it: "Virtualizzazione",
      en: "Virtualization",
      fr: "Virtualisation",
      es: "Virtualización",
    },
  },
  {
    key: "business-applications",
    label: { it: "Business Applications", en: "Business Applications", fr: "Business Applications", es: "Business Applications" },
  },
];

/* ─────────────── SEO metadata ─────────────── */
export async function generateMetadata(
  props: { params: Promise<{ lang: Locale }> }
): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();

  const title = getLabel(
    {
      it: "CertifyQuiz — Quiz e Simulazioni per Certificazioni IT",
      en: "CertifyQuiz — IT Certification Practice Tests & Quizzes",
      fr: "CertifyQuiz — Quiz et Tests d'Entraînement pour Certifications IT",
      es: "CertifyQuiz — Quiz y Simulacros para Certificaciones IT",
    },
    lang
  );

  const description = getLabel(
    {
      it: "Apri porte a cui oggi non puoi ancora bussare. Quiz, simulazioni d'esame e lab per AWS, CCNA, Security+, Azure, CompTIA e 50+ certificazioni IT.",
      en: "Open doors you can't knock on yet. Free practice tests, exam simulations and labs for AWS, CCNA, Security+, Azure, CompTIA and 50+ IT certifications.",
      fr: "Ouvrez des portes encore fermées. Quiz gratuits, simulations d'examen et labs pour AWS, CCNA, Security+, Azure, CompTIA et plus de 50 certifications IT.",
      es: "Abre puertas que hoy ni siquiera puedes tocar. Tests, simulacros y labs para AWS, CCNA, Security+, Azure, CompTIA y 50+ certificaciones IT.",
    },
    lang
  );

  const canonical = `${SITE}/${lang}`;

  return {
    metadataBase: new URL(SITE),
    title,
    description,
    alternates: {
      canonical,
      languages: {
        it: `${SITE}/it`,
        en: `${SITE}/`,
        fr: `${SITE}/fr`,
        es: `${SITE}/es`,
        "x-default": `${SITE}/`,
      },
    },
    openGraph: {
      url: canonical,
      title,
      description,
      siteName: "CertifyQuiz",
      locale: ogLocale[lang],
      type: "website",
      images: [
        {
          url: `${SITE}/og/home-${lang}.png`,
          width: 1200,
          height: 630,
          alt: "CertifyQuiz Home",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE}/og/home-${lang}.png`],
      site: "@CertifyQuiz",
    },
    robots: { index: true, follow: true },
  };
}

/* ─────────────── Pagina ─────────────── */
export default async function LangHome(
  props: { params: Promise<{ lang: Locale }> }
) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();

  // Metriche e lista certificazioni lette lato server (cache dati: 1h / 5 min).
  // In caso di errore restano null: la home usa i fallback (metriche client, soli chip).
  const [homeStats, finderCerts] = await Promise.all([getHomeStats(), getHomeFinderCerts(lang)]);

  // JSON-LD: Breadcrumbs
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE}/${lang}`,
      },
    ],
  } as const;

  // JSON-LD: ItemList categorie (URL localizzati)
  const categoriesItemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Home categories",
    itemListOrder: "http://schema.org/ItemListOrderAscending",
    numberOfItems: categoriesOrder.length,
    itemListElement: categoriesOrder.map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name:
        (c.label as Record<string, string>)[lang] ??
        (c.label as Record<string, string>)["it"] ??
        "",
      url: categoryUrl(lang, c.key),
    })),
  } as const;

  return (
    <>
      <StructuredData id="ld-home-breadcrumb" data={breadcrumbLd} />
      <StructuredData id="ld-home-categories" data={categoriesItemListLd} />
      <main id="main">
        {/* HomeWithAuth gestisce il token e passa isLoggedIn a <Home /> */}
        <HomeWithAuth
          lang={lang}
          showIndustrialAutomation={isIndustrialAutomationPublic(lang)}
          initialStats={homeStats}
          finderCerts={finderCerts}
          updates={getActiveContentBadges(lang, new Date(), await getContentUpdates())}
        />
      </main>
    </>
  );
}
