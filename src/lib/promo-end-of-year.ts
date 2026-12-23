// src/lib/promo-end-of-year.ts
// Speciale Fine Anno 2026: testi, percorsi e lettura delle risposte del server.
// Guide ("discount"): prezzo precedente barrato e percentuale. Mappe ("launch"): prezzo speciale di lancio, senza barrato ne'
// percentuale, con il prezzo che varra' DOPO la campagna indicato come tale. Prezzi, percentuale e
// finestra arrivano SEMPRE da GET /promo/end-of-year-2026/offers: qui nessun importo, sconto o orario calcolato o di ripiego.
import { endOfYearPath, type Locale } from "@/lib/paths";
import { formatMoney } from "@/lib/promo-christmas";

export { formatMoney };
export const END_OF_YEAR_CAMPAIGN = "end-of-year-2026";
export const END_OF_YEAR_PATH: Record<Locale, string> = { en: endOfYearPath("en"), it: endOfYearPath("it"), fr: endOfYearPath("fr"), es: endOfYearPath("es") };

export type SaleResource = "guide" | "map";
export type SalePrice = { amountMinor: number; currency: string } & (
  | { kind: "discount"; listAmountMinor: number; percentOff: number }
  | { kind: "launch"; laterAmountMinor: number }
);
export type SaleOffer = SalePrice & { type: SaleResource; slug: string; title: string; certificationSlug: string; certificationName: string };
export type SaleState = "disabled" | "upcoming" | "active" | "ended";
export type SaleSnapshot = { state: SaleState; startsAt: number; endsAt: number; remainingMs: number; percentOff: number; mapsIncluded: boolean; offers: SaleOffer[] };

const STATES = new Set(["disabled", "upcoming", "active", "ended"]);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN); // nessuna coercizione
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Una riga con importi non validi (non interi, non scontati, senza valuta) si scarta: meglio il listino di un prezzo sbagliato. */
function parseOffer(raw: unknown, percentOff: number): SaleOffer | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const launch = o.kind === "launch";
  if (!launch && o.kind !== "discount") return null;
  const other = num(launch ? o.laterAmountMinor : o.listAmountMinor), amount = num(o.amountMinor);
  if (o.type !== "guide" && o.type !== "map") return null;
  if (!text(o.slug) || !Number.isInteger(other) || !Number.isInteger(amount) || amount <= 0 || amount >= other || !/^[A-Z]{3}$/.test(text(o.currency))) return null;
  return {
    type: o.type, slug: text(o.slug), title: text(o.title) || text(o.slug), certificationSlug: text(o.certificationSlug),
    certificationName: text(o.certificationName), amountMinor: amount, currency: text(o.currency),
    ...(launch ? { kind: "launch" as const, laterAmountMinor: other } : { kind: "discount" as const, listAmountMinor: other, percentOff }),
  };
}

/** Risposta del server -> stato. Null = risposta non valida: chi chiama mostra il listino, mai "offerta terminata". */
export function parseSale(j: unknown): SaleSnapshot | null {
  const o = j as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || o.id !== END_OF_YEAR_CAMPAIGN || !STATES.has(text(o.state))) return null;
  const state = o.state as SaleState;
  const empty = { startsAt: 0, endsAt: 0, remainingMs: 0, percentOff: 0, mapsIncluded: false, offers: [] };
  if (state === "disabled") return { state, ...empty };
  const startsAt = num(o.startsAt), endsAt = num(o.endsAt), remainingMs = num(o.remainingMs), percentOff = num(o.percentOff);
  if (![startsAt, endsAt, remainingMs, percentOff].every(Number.isFinite) || remainingMs < 0 || percentOff <= 0 || percentOff >= 100) return null;
  const offers = state === "active" && Array.isArray(o.offers) ? o.offers.map((x) => parseOffer(x, percentOff)).filter((x): x is SaleOffer => !!x) : [];
  return { state, startsAt, endsAt, remainingMs, percentOff, mapsIncluded: o.mapsIncluded === true, offers };
}

/** Ultimo minuto valido, nel fuso della campagna: la fine del server e' esclusiva (00:00 del giorno dopo -> 23:59). */
export function formatSaleEnd(endsAt: number, lang: Locale): string {
  return new Intl.DateTimeFormat(lang, { timeZone: "Europe/Rome", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(endsAt - 1000));
}

/** Primo giorno dopo la campagna (la fine del server e' esclusiva): "1 gennaio". */
export function formatDayAfter(endsAt: number, lang: Locale): string {
  const text = new Intl.DateTimeFormat(lang, { timeZone: "Europe/Rome", day: "numeric", month: "long" }).format(new Date(endsAt));
  // Il primo del mese e' ordinale in italiano (1°) e in francese (1er).
  return lang === "it" ? text.replace(/^1 /, "1° ") : lang === "fr" ? text.replace(/^1 /, "1er ") : text;
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "");
/** Come le landing di Natale: noindex, canonical su se stessa, hreflang reciproci. */
export function endOfYearMetadata(lang: Locale) {
  return {
    title: EOY_COPY[lang].name + " — CertifyQuiz",
    description: EOY_COPY[lang].metaDescription,
    robots: { index: false, follow: false },
    alternates: {
      canonical: SITE + END_OF_YEAR_PATH[lang],
      languages: {
        "en-US": SITE + END_OF_YEAR_PATH.en, "it-IT": SITE + END_OF_YEAR_PATH.it,
        "fr-FR": SITE + END_OF_YEAR_PATH.fr, "es-ES": SITE + END_OF_YEAR_PATH.es, "x-default": SITE + END_OF_YEAR_PATH.en,
      },
    },
  };
}

/** Due versioni dei testi: le mappe si nominano solo quando la loro vendita singola e' attiva. */
type ByScope = { all: string; guides: string };
type Copy = {
  name: string; metaDescription: string; headline: ByScope; intro: ByScope; cta: string; endsIn: string; until: (when: string) => string;
  was: string; now: string; launch: string; later: (day: string, price: string) => string; guides: string; maps: string; openGuide: string; openMaps: string; termsTitle: string; terms: string[];
  ended: string; endedText: string; upcoming: string; startsOn: (when: string) => string; unavailable: string; seeGuides: string;
  priceChanged: string; signInToBuy: string; days: string;
};

export const EOY_COPY: Record<Locale, Copy> = {
  it: {
    name: "Speciale Fine Anno", metaDescription: "Offerte di fine anno sui materiali PDF di CertifyQuiz.",
    headline: { all: "Guide PDF a −{pct}% e mappe a un prezzo speciale di lancio", guides: "Guide PDF a −{pct}%" },
    intro: {
      all: "Scegli la tua certificazione: paghi una volta sola e i PDF restano tuoi.",
      guides: "Scegli la tua certificazione: paghi una volta sola e la guida resta tua.",
    },
    cta: "Vedi le offerte", endsIn: "Termina tra", until: (d) => `Fino al ${d} (ora di Roma).`, was: "Prezzo precedente", now: "Prezzo scontato",
    launch: "Prezzo speciale di lancio", later: (d, p) => `Dal ${d}: ${p}`,
    guides: "Guide PDF", maps: "Mappe concettuali", openGuide: "Apri la guida", openMaps: "Vai alle mappe",
    termsTitle: "Condizioni",
    terms: [
      "Offerte valide solo per guide e mappe acquistate singolarmente.",
      "Abbonamenti Premium, pacchetti e Christmas Pack mantengono il loro prezzo.",
      "Non cumulabile con altre promozioni.",
      "Se hai già Premium o un pacchetto che include il materiale, non devi acquistarlo.",
      "Il prezzo barrato delle guide è quello praticato prima della promozione.",
    ],
    ended: "Lo Speciale Fine Anno è terminato.", endedText: "Le guide sono di nuovo al prezzo di listino. Le mappe restano acquistabili singolarmente.",
    upcoming: "Lo Speciale Fine Anno sta per iniziare", startsOn: (d) => `Dal ${d} (ora di Roma).`,
    unavailable: "Le informazioni sull'offerta non sono al momento disponibili. Riprova tra qualche istante: questa pagina si aggiorna da sola.",
    seeGuides: "Vai alle guide", priceChanged: "Il prezzo è cambiato: controlla l'importo aggiornato e riprova. Non ti è stato addebitato nulla.",
    signInToBuy: "Accedi per acquistare.", days: "g",
  },
  en: {
    name: "End of Year Sale", metaDescription: "End-of-year offers on CertifyQuiz PDF study materials.",
    headline: { all: "{pct}% off PDF guides, concept maps at a special launch price", guides: "{pct}% off PDF guides" },
    intro: { all: "Pick your certification: pay once and keep the PDFs.", guides: "Pick your certification: pay once and keep the guide." },
    cta: "See the offers", endsIn: "Ends in", until: (d) => `Until ${d} (Rome time).`, was: "Previous price", now: "Sale price",
    launch: "Special launch price", later: (d, p) => `From ${d}: ${p}`,
    guides: "PDF guides", maps: "Concept maps", openGuide: "Open the guide", openMaps: "Go to the maps",
    termsTitle: "Terms",
    terms: [
      "Offers apply only to guides and maps bought individually.",
      "Premium subscriptions, packages and the Christmas Pack keep their price.",
      "Cannot be combined with other promotions.",
      "If you already have Premium or a package that includes the material, you don't need to buy it.",
      "The crossed-out price of the guides is the one charged before the promotion.",
    ],
    ended: "The End of Year Sale is over.", endedText: "Guides are back to their regular price. Maps can still be bought individually.",
    upcoming: "The End of Year Sale is about to start", startsOn: (d) => `From ${d} (Rome time).`,
    unavailable: "Offer information is temporarily unavailable. Please try again shortly: this page refreshes by itself.",
    seeGuides: "Go to the guides", priceChanged: "The price has changed: check the updated amount and try again. You have not been charged.",
    signInToBuy: "Log in to buy.", days: "d",
  },
  fr: {
    name: "Offre de fin d'année", metaDescription: "Offres de fin d'année sur les supports PDF de CertifyQuiz.",
    headline: { all: "Guides PDF à −{pct} % et cartes à un prix spécial de lancement", guides: "Guides PDF à −{pct} %" },
    intro: {
      all: "Choisissez votre certification : vous payez une seule fois et conservez les PDF.",
      guides: "Choisissez votre certification : vous payez une seule fois et conservez le guide.",
    },
    cta: "Voir les offres", endsIn: "Se termine dans", until: (d) => `Jusqu'au ${d} (heure de Rome).`, was: "Prix précédent", now: "Prix remisé",
    launch: "Prix spécial de lancement", later: (d, p) => `À partir du ${d} : ${p}`,
    guides: "Guides PDF", maps: "Cartes conceptuelles", openGuide: "Ouvrir le guide", openMaps: "Voir les cartes",
    termsTitle: "Conditions",
    terms: [
      "Offres valables uniquement pour les guides et les cartes achetés à l'unité.",
      "Les abonnements Premium, les packs et le Christmas Pack conservent leur prix.",
      "Non cumulable avec d'autres promotions.",
      "Si vous avez déjà Premium ou un pack qui inclut le contenu, vous n'avez pas besoin de l'acheter.",
      "Le prix barré des guides est celui pratiqué avant la promotion.",
    ],
    ended: "L'offre de fin d'année est terminée.", endedText: "Les guides sont de nouveau au prix habituel. Les cartes restent disponibles à l'unité.",
    upcoming: "L'offre de fin d'année commence bientôt", startsOn: (d) => `À partir du ${d} (heure de Rome).`,
    unavailable: "Les informations sur l'offre sont momentanément indisponibles. Réessayez dans un instant : cette page se met à jour toute seule.",
    seeGuides: "Voir les guides", priceChanged: "Le prix a changé : vérifiez le montant actualisé et réessayez. Vous n'avez pas été débité.",
    signInToBuy: "Connectez-vous pour acheter.", days: "j",
  },
  es: {
    name: "Oferta de fin de año", metaDescription: "Ofertas de fin de año en los materiales PDF de CertifyQuiz.",
    headline: { all: "Guías PDF con un {pct} % de descuento y mapas a un precio especial de lanzamiento", guides: "Guías PDF con un {pct} % de descuento" },
    intro: {
      all: "Elige tu certificación: pagas una sola vez y los PDF son tuyos.",
      guides: "Elige tu certificación: pagas una sola vez y la guía es tuya.",
    },
    cta: "Ver las ofertas", endsIn: "Termina en", until: (d) => `Hasta el ${d} (hora de Roma).`, was: "Precio anterior", now: "Precio con descuento",
    launch: "Precio especial de lanzamiento", later: (d, p) => `Desde el ${d}: ${p}`,
    guides: "Guías PDF", maps: "Mapas conceptuales", openGuide: "Abrir la guía", openMaps: "Ir a los mapas",
    termsTitle: "Condiciones",
    terms: [
      "Ofertas válidas solo para las guías y los mapas comprados por separado.",
      "Las suscripciones Premium, los paquetes y el Christmas Pack mantienen su precio.",
      "No acumulable con otras promociones.",
      "Si ya tienes Premium o un paquete que incluye el material, no necesitas comprarlo.",
      "El precio tachado de las guías es el que se cobraba antes de la promoción.",
    ],
    ended: "La oferta de fin de año ha terminado.", endedText: "Las guías vuelven a su precio habitual. Los mapas se pueden seguir comprando por separado.",
    upcoming: "La oferta de fin de año está a punto de empezar", startsOn: (d) => `Desde el ${d} (hora de Roma).`,
    unavailable: "La información de la oferta no está disponible por ahora. Inténtalo de nuevo en un momento: esta página se actualiza sola.",
    seeGuides: "Ir a las guías", priceChanged: "El precio ha cambiado: revisa el importe actualizado e inténtalo de nuevo. No se te ha cobrado nada.",
    signInToBuy: "Inicia sesión para comprar.", days: "d",
  },
};

export const scoped = (t: ByScope, mapsIncluded: boolean, percentOff: number) => (mapsIncluded ? t.all : t.guides).replace("{pct}", String(percentOff));
