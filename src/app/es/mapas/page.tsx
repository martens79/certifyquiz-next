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
  title: "Mapas conceptuales PDF | CertifyQuiz",
  alternates: {
    canonical: ALTERNATES.es,
    languages: ALTERNATES,
  },
  openGraph: {
    title: "Mapas conceptuales PDF | CertifyQuiz",
    description:
      "Mapas conceptuales en PDF para las certificaciones IT, con vista previa gratuita.",
    url: ALTERNATES.es,
    siteName: "CertifyQuiz",
    locale: "es_ES",
    type: "website",
  },
};

// Stessi dati (e stessa cache) della pagina: la description nomina l'acquisto singolo solo a vendita aperta.
export async function generateMetadata(): Promise<Metadata> {
  return { ...METADATA, description: pickMapsCopy(MAPS_DESCRIPTION.es, mapsOnSale(await getMapCards("es"))) };
}

export default async function MapasEsPage() {
  const maps = await getMapCards("es");

  return <MapOverviewGrid lang="es" items={maps} updateLabels={contentBadgeLabels("es", "maps", await getContentUpdates())} />;
}
