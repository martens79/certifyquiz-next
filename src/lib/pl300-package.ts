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
