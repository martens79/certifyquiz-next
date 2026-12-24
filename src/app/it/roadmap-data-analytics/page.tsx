import type { Metadata } from "next";
import DataAnalyticsRoadmapPage from "@/components/roadmaps/DataAnalyticsRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "it",
  area: "data-analytics",
  title: "Roadmap Data & Analytics | CertifyQuiz",
  description:
    "Segui un percorso pratico Data & Analytics: fondamenti dei dati, SQL, Power BI, cloud data e competenze da junior data analyst.",
});

export default function Page() {
  return <DataAnalyticsRoadmapPage lang="it" />;
}
