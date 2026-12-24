import type { Metadata } from "next";
import { toHreflang, type Locale } from "@/lib/paths";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "");
const LOCALES: readonly Locale[] = ["it", "en", "fr", "es"];

type HubCopy = Readonly<{
  paths: Readonly<Record<Locale, string>>;
  title: Readonly<Record<Locale, string>>;
  description: Readonly<Record<Locale, string>>;
}>;

/** Pagine indice che erano online senza title, description e canonical (audit 24/12/2026). */
export const HUBS = {
  learningPaths: {
    paths: { it: "/it/percorsi", en: "/paths", fr: "/fr/parcours", es: "/es/rutas" },
    title: {
      it: "Percorsi IT: roadmap per certificazioni | CertifyQuiz",
      en: "IT Learning Paths and Certification Roadmaps | CertifyQuiz",
      fr: "Parcours IT : feuilles de route des certifications | CertifyQuiz",
      es: "Rutas IT: hojas de ruta de certificaciones | CertifyQuiz",
    },
    description: {
      it: "Scegli il percorso IT adatto a te: networking, cybersecurity, cloud, AI, dati e management. Ogni roadmap indica cosa studiare e in che ordine.",
      en: "Choose the IT path that fits you: networking, cybersecurity, cloud, AI, data and management. Each roadmap shows what to study and in what order.",
      fr: "Choisissez votre parcours IT : réseaux, cybersécurité, cloud, IA, données et management. Chaque feuille de route indique quoi étudier et dans quel ordre.",
      es: "Elige tu ruta IT: redes, ciberseguridad, cloud, IA, datos y gestión. Cada hoja de ruta indica qué estudiar y en qué orden.",
    },
  },
  vendors: {
    paths: { it: "/it/hub/vendors", en: "/hub/vendors", fr: "/fr/hub/vendors", es: "/es/hub/vendors" },
    title: {
      it: "Certificazioni IT per vendor | CertifyQuiz",
      en: "IT Certifications by Vendor | CertifyQuiz",
      fr: "Certifications IT par éditeur | CertifyQuiz",
      es: "Certificaciones IT por proveedor | CertifyQuiz",
    },
    description: {
      it: "Trova quiz e materiali per le certificazioni dei principali vendor IT e scegli da dove iniziare la preparazione.",
      en: "Find practice quizzes and study material for the main IT certification vendors, and choose where to start preparing.",
      fr: "Trouvez des quiz et des supports pour les certifications des principaux éditeurs IT et choisissez par où commencer.",
      es: "Encuentra test y materiales para las certificaciones de los principales proveedores IT y elige por dónde empezar.",
    },
  },
} as const satisfies Record<string, HubCopy>;

export function buildHubMetadata(hub: keyof typeof HUBS, lang: Locale): Metadata {
  const { paths, title, description } = HUBS[hub] as HubCopy;
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((l) => [toHreflang(l), `${SITE}${paths[l]}`])
  );
  languages["x-default"] = `${SITE}${paths.en}`;
  const canonical = `${SITE}${paths[lang]}`;
  return {
    title: title[lang],
    description: description[lang],
    robots: { index: true, follow: true },
    alternates: { canonical, languages },
    openGraph: { type: "website", title: title[lang], description: description[lang], url: canonical, siteName: "CertifyQuiz" },
  };
}
