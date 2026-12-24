import type { Metadata } from "next";
import DatabasesRoadmapPage from "@/components/roadmaps/DatabasesRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "databases",
  title: "Database Roadmap 2026 – SQL Server, Oracle, MySQL Certifications | CertifyQuiz",
  description:
    "Step-by-step database career roadmap: SQL Server, Oracle, MySQL and beyond. Learn what to study, in what order, and how to become job-ready in databases.",
});

export default function Page() {
  return <DatabasesRoadmapPage lang="en" />;
}