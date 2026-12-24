import { notFound } from "next/navigation";
import EndOfYearLanding from "@/components/promo/EndOfYearLanding";
import { endOfYearPageVisible } from "@/lib/promo-server";
import { endOfYearMetadata } from "@/lib/promo-end-of-year";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return endOfYearMetadata("es");
}
export default async function Page() {
  if (!(await endOfYearPageVisible())) notFound();
  return <EndOfYearLanding lang="es" />;
}
