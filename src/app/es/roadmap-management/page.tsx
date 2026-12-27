import type { Metadata } from "next";
import ManagementRoadmapPage from "@/components/roadmaps/ManagementRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "es",
  area: "management",
  title: "Roadmap Management IT | CertifyQuiz",
  description:
    "Sigue una ruta práctica de Management IT: fundamentos de project management, ITIL, Agile, Scrum, PMP y liderazgo.",
});

export default function Page() {
  return <ManagementRoadmapPage lang="es" />;
}
