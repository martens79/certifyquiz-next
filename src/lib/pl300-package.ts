// src/lib/pl300-package.ts
// Dolphin Study PL-300 (one-time package, IT/EN/FR/ES). Presentation only: the card appears only when the
// backend returns an ACTIVE offer for slug "pl-300-power-bi-data-analyst" (or an inactive one to an admin); until the
// offer is activated nothing changes on the certification page. The scope note names what the package really includes
// (offer inclusions checked by the backend SQL): the reviews of the 4 topics, the PDF guide and the concept maps in
// the selected language. No exam-simulation, lab or pass-guarantee claim; no Microsoft affiliation.
import type { Locale } from "@/lib/paths";

export const PL300_SLUG = "pl-300-power-bi-data-analyst";

/** Name used in the package title: "PL-300 Study" in every language. */
export const PL300_PACKAGE_NAME = "PL-300";

export const PL300_PACKAGE_NOTE: Record<Locale, string> = {
  it: "Include i ripassi dei 4 argomenti, la guida PDF e le mappe concettuali nella lingua selezionata. Preparazione indipendente: CertifyQuiz non rilascia la certificazione e non è affiliato a Microsoft.",
  en: "Includes the reviews of all 4 topics, the PDF guide and the concept maps in the language you selected. Independent preparation: CertifyQuiz does not issue the certification and is not affiliated with Microsoft.",
  fr: "Comprend les révisions des 4 thèmes, le guide PDF et les cartes conceptuelles dans la langue sélectionnée. Préparation indépendante : CertifyQuiz ne délivre pas la certification et n'est pas affilié à Microsoft.",
  es: "Incluye los repasos de los 4 temas, la guía PDF y los mapas conceptuales en el idioma seleccionado. Preparación independiente: CertifyQuiz no emite la certificación y no está afiliado a Microsoft.",
};

export function isPl300Slug(slug: string | null | undefined): boolean {
  return slug === PL300_SLUG;
}

export function pl300PackageNote(slug: string | null | undefined, lang: Locale): string | undefined {
  return isPl300Slug(slug) ? PL300_PACKAGE_NOTE[lang] : undefined;
}

/** Free sample data (five approved CSV files only), served as a static file: no auth, no filesystem access by request. */
export const PL300_LAB_CSV_ZIP_PATH = "/downloads/pl-300/PL-300-lab-CSV.zip";
export const PL300_LAB_CSV_FILES = ["Vendite.csv", "Budget.csv", "Saldi.csv", "RegioneUtente.csv", "Trend.csv"] as const;

export const PL300_LAB_CSV_COPY: Record<Locale, { title: string; body: string; cta: string }> = {
  it: {
    title: "Dati di esempio PL-300 (gratuiti)",
    body: "Cinque file CSV di esempio (Vendite, Budget, Saldi, RegioneUtente, Trend) usati negli esempi della guida, per esercitarti con Power BI Desktop. Dati sintetici, download gratuito e senza registrazione.",
    cta: "Scarica i CSV (ZIP)",
  },
  en: {
    title: "PL-300 sample data (free)",
    body: "Five sample CSV files (Vendite, Budget, Saldi, RegioneUtente, Trend) used in the guide's examples, to practise with Power BI Desktop. Synthetic data, free download, no sign-up.",
    cta: "Download the CSV files (ZIP)",
  },
  fr: {
    title: "Données d'exemple PL-300 (gratuites)",
    body: "Cinq fichiers CSV d'exemple (Vendite, Budget, Saldi, RegioneUtente, Trend) utilisés dans les exemples du guide, pour vous exercer avec Power BI Desktop. Données synthétiques, téléchargement gratuit et sans inscription.",
    cta: "Télécharger les CSV (ZIP)",
  },
  es: {
    title: "Datos de ejemplo PL-300 (gratis)",
    body: "Cinco archivos CSV de ejemplo (Vendite, Budget, Saldi, RegioneUtente, Trend) usados en los ejemplos de la guía, para practicar con Power BI Desktop. Datos sintéticos, descarga gratuita y sin registro.",
    cta: "Descargar los CSV (ZIP)",
  },
};
