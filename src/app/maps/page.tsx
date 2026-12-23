import type { Metadata } from "next";
import { contentBadgeLabels } from "@/lib/content-update-badges";
import { getContentUpdates } from "@/lib/server/content-updates";
import { getMapCards } from "@/lib/server/maps";
import { MAPS_DESCRIPTION, mapsOnSale, pickMapsCopy } from "@/lib/map-overview-copy";
import MapOverviewGrid from "@/components/maps/MapOverviewGrid";

const ALTERNATES = {
  en: "https://www.certifyquiz.com/maps",
  it: "https://www.certifyquiz.com/it/mappe",
  fr: "https://www.certifyquiz.com/fr/cartes",
  es: "https://www.certifyquiz.com/es/mapas",
};

const METADATA: Metadata = {
  title: "Concept Maps (PDF) | CertifyQuiz",
  alternates: {
    canonical: ALTERNATES.en,
    languages: ALTERNATES,
  },
  openGraph: {
    title: "Concept Maps (PDF) | CertifyQuiz",
    description:
      "Downloadable PDF concept maps for IT certifications, with free preview.",
    url: ALTERNATES.en,
    siteName: "CertifyQuiz",
    locale: "en_US",
    type: "website",
  },
};

// Stessi dati (e stessa cache) della pagina: la description nomina l'acquisto singolo solo a vendita aperta.
export async function generateMetadata(): Promise<Metadata> {
  return { ...METADATA, description: pickMapsCopy(MAPS_DESCRIPTION.en, mapsOnSale(await getMapCards("en"))) };
}

export default async function MapsPage() {
  const maps = await getMapCards("en");

  return <MapOverviewGrid lang="en" items={maps} updateLabels={contentBadgeLabels("en", "maps", await getContentUpdates())} />;
}
