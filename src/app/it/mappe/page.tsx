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
  title: "Mappe concettuali PDF | CertifyQuiz",
  alternates: {
    canonical: ALTERNATES.it,
    languages: ALTERNATES,
  },
  openGraph: {
    title: "Mappe concettuali PDF | CertifyQuiz",
    description:
      "Mappe concettuali in PDF per le certificazioni IT, con anteprima gratuita.",
    url: ALTERNATES.it,
    siteName: "CertifyQuiz",
    locale: "it_IT",
    type: "website",
  },
};

// Stessi dati (e stessa cache) della pagina: la description nomina l'acquisto singolo solo a vendita aperta.
export async function generateMetadata(): Promise<Metadata> {
  return { ...METADATA, description: pickMapsCopy(MAPS_DESCRIPTION.it, mapsOnSale(await getMapCards("it"))) };
}

export default async function MappeItPage() {
  const maps = await getMapCards("it");

  return <MapOverviewGrid lang="it" items={maps} updateLabels={contentBadgeLabels("it", "maps", await getContentUpdates())} />;
}
