import type { Metadata } from "next";
import VirtualizationRoadmapPage from "@/components/roadmaps/VirtualizationRoadmapPage";
import { buildRoadmapMetadata } from "@/lib/roadmap-metadata";

export const metadata: Metadata = buildRoadmapMetadata({
  lang: "en",
  area: "virtualization",
  title: "Virtualization Roadmap 2026 – VMware, Hyper-V Certifications | CertifyQuiz",
  description:
    "Step-by-step virtualization career roadmap: VMware VCP, Microsoft Hyper-V and beyond. Learn what to study, in what order, and how to become job-ready in virtualization.",
});

export default function Page() {
  return <VirtualizationRoadmapPage lang="en" />;
}