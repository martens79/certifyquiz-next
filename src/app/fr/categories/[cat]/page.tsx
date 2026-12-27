import type { Metadata } from "next";
import LangCategoryPage, {
  generateMetadata as generateLangCategoryMetadata,
} from "@/app/[lang]/categorie/[cat]/page";

/** Stessi metadata (title, canonical, hreflang) della pagina [lang]: qui mancavano del tutto. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ cat: string }>;
}): Promise<Metadata> {
  const { cat } = await params;
  return generateLangCategoryMetadata({ params: Promise.resolve({ lang: "fr", cat: cat }) });
}

export default async function Page({
  params,
}: {
  params: Promise<{ cat: string }>;
}) {
  const { cat } = await params;
  return <LangCategoryPage params={Promise.resolve({ lang: "fr", cat })} />;
}
