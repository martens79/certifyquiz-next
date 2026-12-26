import type { Metadata } from "next";
import DataAnalyticsRoadmapPage from "@/components/roadmaps/DataAnalyticsRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "fr",
  area: "data-analytics",
  title: "Roadmap Data & Analytics | CertifyQuiz",
  description:
    "Suivez un parcours pratique Data & Analytics : fondamentaux des données, SQL, Power BI, cloud data et compétences de junior data analyst.",
});

export default function Page() {
  return <DataAnalyticsRoadmapPage lang="fr" />;
}
