import type { Metadata } from "next";
import AIRoadmapPage from "@/components/roadmaps/AIRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "ai",
  title: "AI & Machine Learning Roadmap 2026 – AWS ML, Azure AI, TensorFlow | CertifyQuiz",
  description:
    "Step-by-step AI and machine learning career roadmap: AWS ML Specialty, Azure AI-103, Google TensorFlow and beyond. Learn what to study and how to break into AI.",
});

export default function Page() {
  return <AIRoadmapPage lang="en" />;
}