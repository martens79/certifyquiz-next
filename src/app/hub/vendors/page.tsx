import VendorsIndexView from "../../_views/VendorsIndexView";
import { buildHubMetadata } from "@/lib/seo/hub-metadata";

export const metadata = buildHubMetadata("vendors", "en");

export default function Page() {
  return <VendorsIndexView lang="en" />;
}
