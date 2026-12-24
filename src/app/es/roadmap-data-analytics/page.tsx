import type { Metadata } from "next";
import DataAnalyticsRoadmapPage from "@/components/roadmaps/DataAnalyticsRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "es",
  area: "data-analytics",
  title: "Roadmap Data & Analytics | CertifyQuiz",
  description:
    "Sigue una ruta práctica de Data & Analytics: fundamentos de datos, SQL, Power BI, cloud data y competencias de junior data analyst.",
});

export default function Page() {
  return <DataAnalyticsRoadmapPage lang="es" />;
}
