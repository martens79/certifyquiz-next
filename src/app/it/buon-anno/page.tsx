import { notFound } from "next/navigation";
import NewYearLanding from "@/components/promo/NewYearLanding";
import { newYearPageVisible } from "@/lib/promo-server";
import { nyMetadata } from "@/lib/promo-newyear";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return nyMetadata("it");
}
export default async function Page() {
  if (!(await newYearPageVisible())) notFound();
  return <NewYearLanding lang="it" />;
}
