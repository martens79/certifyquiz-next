// src/app/categories/[slug]/page.tsx
import type { Metadata } from "next";
import LangCategoryPage, {
  generateMetadata as generateLangCategoryMetadata,
} from "@/app/[lang]/categorie/[cat]/page";

const EN_TO_KEY: Record<string, string> = {
  fundamentals: "base",
  basics: "base",
  security: "sicurezza",
  networking: "reti",
  cloud: "cloud",
  databases: "database",
  programming: "programmazione",
  virtualization: "virtualizzazione",
  "artificial-intelligence": "ai",
  ai: "ai",
  management: "management",
  "data-analytics": "data-analytics",
  "business-applications": "business-applications",
};

/** Stessi metadata (title, canonical, hreflang) della pagina [lang]: qui mancavano del tutto. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return generateLangCategoryMetadata({ params: Promise.resolve({ lang: "en", cat: EN_TO_KEY[slug] ?? slug }) });
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const mapped = EN_TO_KEY[slug] ?? slug;

  return (
    <LangCategoryPage
      params={Promise.resolve({ lang: "en", cat: mapped })}
    />
  );
}
