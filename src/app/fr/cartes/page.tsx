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
  title: "Cartes conceptuelles PDF | CertifyQuiz",
  alternates: {
    canonical: ALTERNATES.fr,
    languages: ALTERNATES,
  },
  openGraph: {
    title: "Cartes conceptuelles PDF | CertifyQuiz",
    description:
      "Cartes conceptuelles en PDF pour les certifications IT, avec aperçu gratuit.",
    url: ALTERNATES.fr,
    siteName: "CertifyQuiz",
    locale: "fr_FR",
    type: "website",
  },
};

// Stessi dati (e stessa cache) della pagina: la description nomina l'acquisto singolo solo a vendita aperta.
export async function generateMetadata(): Promise<Metadata> {
  return { ...METADATA, description: pickMapsCopy(MAPS_DESCRIPTION.fr, mapsOnSale(await getMapCards("fr"))) };
}

export default async function CartesFrPage() {
  const maps = await getMapCards("fr");

  return <MapOverviewGrid lang="fr" items={maps} updateLabels={contentBadgeLabels("fr", "maps", await getContentUpdates())} />;
}
