import type { Metadata } from "next";
import ManagementRoadmapPage from "@/components/roadmaps/ManagementRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "it",
  area: "management",
  title: "Roadmap Management IT | CertifyQuiz",
  description:
    "Segui un percorso pratico di Management IT: basi di project management, ITIL, Agile, Scrum, PMP e leadership.",
});

export default function Page() {
  return <ManagementRoadmapPage lang="it" />;
}
