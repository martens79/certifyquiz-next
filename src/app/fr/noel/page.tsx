import { notFound } from "next/navigation";
import ChristmasLanding from "@/components/promo/ChristmasLanding";
import { christmasPageVisible } from "@/lib/promo-server";
import { christmasMetadata } from "@/lib/promo-christmas";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return christmasMetadata("fr");
}
export default async function Page() {
  if (!(await christmasPageVisible())) notFound();
  return <ChristmasLanding lang="fr" />;
}
