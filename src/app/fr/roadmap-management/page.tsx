import type { Metadata } from "next";
import ManagementRoadmapPage from "@/components/roadmaps/ManagementRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "fr",
  area: "management",
  title: "Roadmap Management IT | CertifyQuiz",
  description:
    "Suivez un parcours pratique de Management IT : bases du project management, ITIL, Agile, Scrum, PMP et leadership.",
});

export default function Page() {
  return <ManagementRoadmapPage lang="fr" />;
}
