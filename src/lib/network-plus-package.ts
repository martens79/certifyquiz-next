// Network+ Study: presentation only; visibility and included resources come from backend offers.
import type { Locale } from "@/lib/paths";
export const NETWORK_PLUS_SLUG = "comptia-network-plus";
export const NETWORK_PLUS_PACKAGE_NAME = "Network+";
export const NETWORK_PLUS_PACKAGE_NOTE: Record<Locale, string> = {
  it: "Preparazione indipendente per Network+ N10-009. CertifyQuiz non rilascia la certificazione e non è affiliato a CompTIA.",
  en: "Independent preparation for Network+ N10-009. CertifyQuiz does not issue the certification and is not affiliated with CompTIA.",
  fr: "Préparation indépendante à Network+ N10-009. CertifyQuiz ne délivre pas la certification et n’est pas affilié à CompTIA.",
  es: "Preparación independiente para Network+ N10-009. CertifyQuiz no emite la certificación y no está afiliado a CompTIA.",
};
export function isNetworkPlusSlug(slug: string | null | undefined): boolean {
  return slug === NETWORK_PLUS_SLUG;
}
export function networkPlusPackageNote(slug: string | null | undefined, lang: Locale): string | undefined {
  return isNetworkPlusSlug(slug) ? NETWORK_PLUS_PACKAGE_NOTE[lang] : undefined;
}
