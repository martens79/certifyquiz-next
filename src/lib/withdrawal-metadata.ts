import type { Metadata } from "next";
import type { Locale } from "@/lib/paths";
import { WITHDRAW_COPY, WITHDRAW_PATH } from "@/lib/withdrawal";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "");
const HREFLANG: Record<Locale, string> = { it: "it-IT", en: "en-US", fr: "fr-FR", es: "es-ES" };

export function withdrawalMetadata(lang: Locale): Metadata {
  const t = WITHDRAW_COPY[lang];
  const languages: Record<string, string> = Object.fromEntries(
    (Object.keys(WITHDRAW_PATH) as Locale[]).map((l) => [HREFLANG[l], `${SITE}${WITHDRAW_PATH[l]}`])
  );
  languages["x-default"] = `${SITE}${WITHDRAW_PATH.en}`;
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { canonical: `${SITE}${WITHDRAW_PATH[lang]}`, languages },
  };
}
