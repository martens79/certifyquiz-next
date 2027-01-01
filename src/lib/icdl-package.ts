// src/lib/icdl-package.ts
// Dolphin Study ICDL (one-time package, 12,90 EUR, IT/EN/FR/ES). Presentation only: the card appears only when the
// backend returns an ACTIVE offer for slug "icdl" (or an inactive one to an admin). Database name of the
// certification is "ECDL": the package carries "ECDL (ICDL) Study" in Italian and "ICDL Study" elsewhere.
// The scope note names what the package really includes (offer inclusions checked by activate.sql): the reviews
// of the 9 topics, the PDF guide and the concept maps in the selected language. No exam-simulation claim.
import type { Locale } from "@/lib/paths";
import { ai103ShortName } from "@/lib/ai103-release";
import { isPl300Slug, PL300_PACKAGE_NAME } from "@/lib/pl300-package";
import { isNetworkPlusSlug, NETWORK_PLUS_PACKAGE_NAME } from "@/lib/network-plus-package";

export const ICDL_SLUG = "icdl";

const CERT_NAME: Record<Locale, string> = { it: "ECDL (ICDL)", en: "ICDL", fr: "ICDL", es: "ICDL" };

export const ICDL_PACKAGE_NOTE: Record<Locale, string> = {
  it: "Include i ripassi dei 9 argomenti, la guida PDF e le mappe concettuali nella lingua selezionata.",
  en: "Includes the reviews of all 9 topics, the PDF guide and the concept maps in the language you selected.",
  fr: "Comprend les révisions des 9 thèmes, le guide PDF et les cartes conceptuelles dans la langue sélectionnée.",
  es: "Incluye los repasos de los 9 temas, la guía PDF y los mapas conceptuales en el idioma seleccionado.",
};

export function isIcdlSlug(slug: string | null | undefined): boolean {
  return slug === ICDL_SLUG;
}

/** Certification name used in package names ("<name> Study"); other certifications keep their own name. */
export function packageCertificationName(
  slug: string | null | undefined,
  name: string | null | undefined,
  lang: Locale
): string | null | undefined {
  const ai103 = ai103ShortName(slug);
  if (ai103) return ai103;
  if (isPl300Slug(slug)) return PL300_PACKAGE_NAME;
  if (isNetworkPlusSlug(slug)) return NETWORK_PLUS_PACKAGE_NAME;
  return isIcdlSlug(slug) ? CERT_NAME[lang] : name;
}

export function icdlPackageNote(slug: string | null | undefined, lang: Locale): string | undefined {
  return isIcdlSlug(slug) ? ICDL_PACKAGE_NOTE[lang] : undefined;
}
