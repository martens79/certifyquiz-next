import VendorsIndexView from "../../../_views/VendorsIndexView";
import type { Locale } from "@/lib/i18n";
import { buildHubMetadata } from "@/lib/seo/hub-metadata";

export async function generateMetadata(props: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await props.params;
  return buildHubMetadata("vendors", lang);
}

export default async function Page(
  props: { params: Promise<{ lang: Locale }> }
) {
  const { lang } = await props.params;
  return <VendorsIndexView lang={lang} />;
}
