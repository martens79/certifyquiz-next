import type { Metadata } from "next";
import ProgrammingRoadmapPage from "@/components/roadmaps/ProgrammingRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "programming",
  title: "Programming Roadmap 2026 – Python, Java, C# Certifications | CertifyQuiz",
  description:
    "Step-by-step programming career roadmap: Python, Java, C#/.NET and beyond. Learn what to study, in what order, and how to become a certified developer.",
});

export default function Page() {
  return <ProgrammingRoadmapPage lang="en" />;
}