import type { Metadata } from "next";
import ManagementRoadmapPage from "@/components/roadmaps/ManagementRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "management",
  title: "IT Management Roadmap | CertifyQuiz",
  description:
    "Follow a practical IT management roadmap from project foundations to ITIL, Agile, Scrum, PMP, and leadership skills.",
});

export default function Page() {
  return <ManagementRoadmapPage lang="en" />;
}
