// src/lib/ai103-release.ts
// Rilascio AI-103 (certification_id 55, slug storico azure-ai-102-*). Il database conserva ancora il nome
// AI-102: qui lo sostituiamo nelle superfici pubbliche. Slug, URL, canonical e hreflang non cambiano.
// Va pubblicato insieme all'import in Production del banco AI-103.
import { AI103_DISPLAY_NAME, isAi103Slug } from "@/lib/ai103-public-copy";
import type { Locale } from "@/lib/paths";

export const AI103_CERT_NAME = "Microsoft Azure AI-103 AI Apps and Agents Developer Associate";

/** Nome breve ("AI-103") per intestazioni quiz e pacchetti; undefined per ogni altra certificazione. */
export function ai103ShortName(slug: string | null | undefined): string | undefined {
  return isAi103Slug(slug) ? AI103_DISPLAY_NAME : undefined;
}

/** Nome completo; per le altre certificazioni restituisce `fallback` invariato. */
export function ai103CertName<T>(slug: string | null | undefined, fallback: T): T | string {
  return isAi103Slug(slug) ? AI103_CERT_NAME : fallback;
}

/** Nota di ambito del pacchetto Dolphin Study AI-103 (la card compare solo con un'offerta attiva dal backend). */
export const AI103_PACKAGE_NOTE: Record<Locale, string> = {
  it: "Include i ripassi dei 6 argomenti, la guida PDF e le mappe concettuali nella lingua selezionata. Preparazione indipendente per AI-103: CertifyQuiz non rilascia la certificazione e non è affiliato a Microsoft.",
  en: "Includes the reviews of all 6 topics, the PDF guide and the concept maps in the language you selected. Independent AI-103 preparation: CertifyQuiz does not issue the certification and is not affiliated with Microsoft.",
  fr: "Comprend les révisions des 6 thèmes, le guide PDF et les cartes conceptuelles dans la langue sélectionnée. Préparation indépendante à AI-103 : CertifyQuiz ne délivre pas la certification et n’est pas affilié à Microsoft.",
  es: "Incluye los repasos de los 6 temas, la guía PDF y los mapas conceptuales en el idioma seleccionado. Preparación independiente para AI-103: CertifyQuiz no emite la certificación y no está afiliado a Microsoft.",
};

export function ai103PackageNote(slug: string | null | undefined, lang: Locale): string | undefined {
  return isAi103Slug(slug) ? AI103_PACKAGE_NOTE[lang] : undefined;
}
