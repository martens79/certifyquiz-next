import type { Metadata } from "next";
import DataAnalyticsRoadmapPage from "@/components/roadmaps/DataAnalyticsRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "data-analytics",
  title:
    "Data & Analytics Roadmap 2026 – From SQL Foundations to DP-900, PL-300 and Power BI | CertifyQuiz",
  description:
    "Step-by-step data and analytics career roadmap: SQL foundations, Microsoft DP-900, Power BI PL-300 and practical analytics skills. Learn what to study, in what order, and how to build a strong data career path.",
});

export default function Page() {
  return <DataAnalyticsRoadmapPage lang="en" />;
}