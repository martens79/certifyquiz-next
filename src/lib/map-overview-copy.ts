// src/lib/map-overview-copy.ts
// Testi pubblici della pagina Mappe (sottotitolo e description). L'acquisto singolo si nomina SOLO quando il server dice che
// la vendita e' aperta (purchase_available): prima dell'apertura, a vendita spenta e nell'app Android restano i testi "Premium".
// Nessun importo qui: i prezzi arrivano sempre dal server.
import type { Locale } from "@/lib/paths";

type ByOffer = { premiumOnly: string; single: string };

export const MAPS_SUBTITLE: Record<Locale, ByOffer> = {
  it: {
    premiumOnly: "Mappe concettuali scaricabili in PDF per fissare i concetti chiave delle certificazioni: anteprima gratuita, versione completa inclusa in Premium.",
    single: "Mappe concettuali scaricabili in PDF per fissare i concetti chiave delle certificazioni: anteprima gratuita, versione completa inclusa in Premium o acquistabile singolarmente.",
  },
  en: {
    premiumOnly: "Downloadable PDF concept maps to lock in the key ideas of each certification: free preview, full version included in Premium.",
    single: "Downloadable PDF concept maps to lock in the key ideas of each certification: free preview, full version included in Premium or available as a single purchase.",
  },
  fr: {
    premiumOnly: "Cartes conceptuelles PDF téléchargeables pour ancrer les notions clés de chaque certification : aperçu gratuit, version complète incluse dans Premium.",
    single: "Cartes conceptuelles PDF téléchargeables pour ancrer les notions clés de chaque certification : aperçu gratuit, version complète incluse dans Premium ou disponible à l'unité.",
  },
  es: {
    premiumOnly: "Mapas conceptuales en PDF descargables para fijar las ideas clave de cada certificación: vista previa gratuita, versión completa incluida en Premium.",
    single: "Mapas conceptuales en PDF descargables para fijar las ideas clave de cada certificación: vista previa gratuita, versión completa incluida en Premium o disponible por separado.",
  },
};

export const MAPS_DESCRIPTION: Record<Locale, ByOffer> = {
  it: {
    premiumOnly: "Mappe concettuali in PDF per le certificazioni IT. Anteprima gratuita, versione completa inclusa in Premium.",
    single: "Mappe concettuali in PDF per le certificazioni IT. Anteprima gratuita, versione completa inclusa in Premium o acquistabile singolarmente.",
  },
  en: {
    premiumOnly: "Downloadable PDF concept maps for IT certifications. Free preview, full version included in Premium.",
    single: "Downloadable PDF concept maps for IT certifications. Free preview, full version included in Premium or available as a single purchase.",
  },
  fr: {
    premiumOnly: "Cartes conceptuelles en PDF pour les certifications IT. Aperçu gratuit, version complète incluse dans Premium.",
    single: "Cartes conceptuelles en PDF pour les certifications IT. Aperçu gratuit, version complète incluse dans Premium ou disponible à l'unité.",
  },
  es: {
    premiumOnly: "Mapas conceptuales en PDF para las certificaciones IT. Vista previa gratuita, versión completa incluida en Premium.",
    single: "Mapas conceptuales en PDF para las certificaciones IT. Vista previa gratuita, versión completa incluida en Premium o disponible por separado.",
  },
};

/** Vero se almeno una raccolta e' acquistabile singolarmente secondo il server. */
export const mapsOnSale = (items: readonly { purchase_available?: boolean }[]): boolean => items.some((i) => i.purchase_available === true);

export const pickMapsCopy = (t: ByOffer, onSale: boolean): string => (onSale ? t.single : t.premiumOnly);
