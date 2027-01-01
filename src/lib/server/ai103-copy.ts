// src/lib/server/ai103-copy.ts
// Solo lato server (importa il file dati della certificazione, da non includere nei bundle client).
import AzureAI102 from "@/certifications/data/azure-ai-102";
import { AI103_SLUG } from "@/lib/ai103-public-copy";
import { AI103_CERT_NAME } from "@/lib/ai103-release";

/** Sostituisce nome e descrizione AI-102 di una riga certificazione del backend; le altre righe restano identiche. */
export function withAi103Copy<T extends object>(row: T): T {
  const slug = (row as { slug?: unknown } | null)?.slug;
  if (slug !== AI103_SLUG) return row;
  const d = AzureAI102.description;
  return {
    ...row,
    name: AI103_CERT_NAME,
    name_en: AI103_CERT_NAME,
    name_fr: AI103_CERT_NAME,
    name_es: AI103_CERT_NAME,
    description: d.it,
    description_en: d.en,
    description_fr: d.fr,
    description_es: d.es,
  };
}
