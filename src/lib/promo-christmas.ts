// src/lib/promo-christmas.ts
// Christmas Pack 2026: testi, percorsi e helper. Prezzo, durata e finestra arrivano SEMPRE dal server
// (/promo/*): qui non c'e' nessun orario o importo "di fallback" che possa mostrare un'offerta non reale.
import { christmasPath, type Locale } from "@/lib/paths";

export const CHRISTMAS_CAMPAIGN = "christmas-2026";

export type PromoCampaign = {
  id: string; state: "active" | "upcoming" | "ended" | "disabled";
  startsAt: number; endsAt: number; serverNow: number; remainingMs: number;
  amountMinor?: number | null; currency?: string; durationDays?: number | null;
};

// Fonte unica dei percorsi: lib/paths.ts (usata anche dal LocaleSwitcher).
export const CHRISTMAS_PATH: Record<Locale, string> = { en: christmasPath("en"), it: christmasPath("it"), fr: christmasPath("fr"), es: christmasPath("es") };

/** Only an offered certification may be selected from a deep link or login return. */
export function christmasSelection(search: string, offers: readonly { certificationSlug: string }[]): string {
  const slug = new URLSearchParams(search).get("cert");
  return slug && offers.some((offer) => offer.certificationSlug === slug) ? slug : "";
}

export function christmasOfferHref(lang: Locale, slug?: string | null): string {
  return CHRISTMAS_PATH[lang] + (slug ? `?cert=${encodeURIComponent(slug)}` : "");
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "");
/** Metadata comuni delle landing: noindex, canonical su se stessa, hreflang reciproci tra le 4 lingue. */
export function christmasMetadata(lang: Locale) {
  return {
    title: COPY[lang].heroTitle + " \u2014 CertifyQuiz",
    robots: { index: false, follow: false },
    alternates: {
      canonical: SITE + CHRISTMAS_PATH[lang],
      languages: {
        "en-US": SITE + CHRISTMAS_PATH.en, "it-IT": SITE + CHRISTMAS_PATH.it,
        "fr-FR": SITE + CHRISTMAS_PATH.fr, "es-ES": SITE + CHRISTMAS_PATH.es,
        "x-default": SITE + CHRISTMAS_PATH.en,
      },
    },
  };
}
export const loginPath = (lang: Locale) => (lang === "en" ? "/login" : `/${lang}/login`);

export function formatMoney(amountMinor: number, currency: string, lang: Locale): string {
  return new Intl.NumberFormat(lang, { style: "currency", currency }).format(amountMinor / 100);
}

export type LandingPhase = "loading" | "upcoming" | "active" | "ended" | "disabled" | "error";
export type ChristmasStatus = { state: "upcoming" | "active" | "ended" | "disabled"; startsAt: number; endsAt: number; remainingMs: number };

/**
 * Valida la risposta di GET /promo/christmas-2026/status. Qualsiasi risposta non valida (null, id errato, stato sconosciuto,
 * tempi non numerici) restituisce null: il chiamante la tratta come ERRORE, mai come "campagna terminata".
 */
export function parseChristmasStatus(j: unknown): ChristmasStatus | null {
  const o = j as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || o.id !== CHRISTMAS_CAMPAIGN) return null;
  const st = o.state;
  if (st !== "upcoming" && st !== "active" && st !== "ended" && st !== "disabled") return null;
  const num = (v: unknown) => (typeof v === "number" ? v : NaN); // niente coercizione: null/stringhe non sono tempi validi
  const startsAt = num(o.startsAt), endsAt = num(o.endsAt), remainingMs = num(o.remainingMs);
  if (st === "upcoming" || st === "active") {
    if (![startsAt, endsAt, remainingMs].every(Number.isFinite) || remainingMs < 0) return null;
  }
  return { state: st, startsAt: Number.isFinite(startsAt) ? startsAt : 0, endsAt: Number.isFinite(endsAt) ? endsAt : 0, remainingMs: Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0 };
}

export type ChristmasPriceInfo = { amountMinor: number; currency: string; durationDays: number };
/** Prezzo/durata dalla risposta di /offers (stessa offerta per tutte le certificazioni). Null se mancano dati validi: mai 0 EUR. */
export function parseOfferPrice(j: unknown): ChristmasPriceInfo | null {
  const offers = (j as { offers?: unknown } | null)?.offers;
  if (!Array.isArray(offers) || !offers.length) return null;
  const o = offers[0] as Record<string, unknown>;
  const amountMinor = typeof o?.amountMinor === "number" ? o.amountMinor : NaN, durationDays = typeof o?.durationDays === "number" ? o.durationDays : NaN;
  if (!(amountMinor > 0) || !(durationDays > 0) || typeof o.currency !== "string" || !o.currency) return null;
  return { amountMinor, currency: o.currency, durationDays };
}

/** Data/ora di apertura dal timestamp del server, nel fuso della campagna (Europe/Rome). */
export function formatOpening(ms: number, lang: Locale): string {
  return new Intl.DateTimeFormat(lang, { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
}

/** Scomposizione del tempo residuo (millisecondi del SERVER, mai l'orologio del dispositivo). */
export function splitRemaining(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** Giorni residui di un accesso (arrotondati per eccesso, minimo 0). */
export function daysLeft(endsAtIso: string | null | undefined, nowMs = Date.now()): number {
  const t = endsAtIso ? Date.parse(endsAtIso) : NaN;
  return Number.isFinite(t) ? Math.max(0, Math.ceil((t - nowMs) / 86400000)) : 0;
}

type Copy = {
  name: string; badge: string; bannerTitle: string; bannerText: string; cta: string; learn: string;
  heroTitle: string; heroText: string; includes: string[]; scope: string; noRenew: string; chooseCert: string;
  chooseHint: string; chooseContinue: string; buy: (cert: string) => string; endsIn: string; startsIn: string; d: string; h: string; m: string; s: string;
  ended: string; loginFirst: string; terms: string; cardTitle: (cert: string) => string; cardText: string;
  permanent: string; permanentCta: string; profileTitle: string; profileLeft: (n: number) => string; profileUntil: string;
  successTitle: string; successText: (date: string) => string;
  opensOn: (when: string) => string; notYet: string; unavailable: string;
  errors: Record<string, string>; reasons: Record<string, string>; pricingTitle: string; pricingText: string; soldWindow: string;
};

export const COPY: Record<Locale, Copy> = {
  it: {
    name: "Christmas Pack", badge: "Offerta di Natale", bannerTitle: "Christmas Pack: 30 giorni di Premium a {price}",
    bannerText: "Studia a fondo la tua certificazione durante le feste. Pagamento unico, nessun rinnovo.", cta: "Scopri l'offerta", learn: "Dettagli",
    heroTitle: "Christmas Pack: 30 giorni di Premium su tutta la piattaforma",
    heroText: "Un solo pagamento di {price}, 30 giorni di accesso Premium a tutta la piattaforma e il download di guide e mappe della certificazione che scegli.",
    includes: ["Tutte le funzionalità Premium su tutta la piattaforma per 30 giorni", "Download di guide e mappe della certificazione scelta", "Pagamento unico: nessun rinnovo automatico", "Puoi comunque acquistare in seguito l'accesso permanente alla certificazione"],
    scope: "Le guide e le mappe scaricabili sono quelle della sola certificazione che scegli all'acquisto.", noRenew: "Nessun rinnovo automatico: alla scadenza non verrà addebitato nulla.",
    chooseCert: "Scegli la certificazione", chooseHint: "Seleziona la certificazione per cui scaricare guide e mappe.", chooseContinue: "Scegli e continua", buy: (c) => `Acquista Christmas Pack — ${c}`,
    endsIn: "L'offerta termina tra", startsIn: "L'offerta inizia tra", d: "giorni", h: "ore", m: "min", s: "sec", ended: "Offerta terminata.",
    loginFirst: "Accedi per acquistare", terms: "Un Christmas Pack per account. Non disponibile se hai già Premium attivo o un abbonamento in corso. I 30 giorni partono dall'attivazione.",
    cardTitle: (c) => `Christmas Pack per ${c}`, cardText: "30 giorni di Premium e guide e mappe di questa certificazione.", permanent: "Preferisci l'accesso permanente a questa certificazione?", permanentCta: "Vedi il pacchetto permanente",
    profileTitle: "Christmas Pack", profileLeft: (n) => (n === 1 ? "1 giorno rimasto" : `${n} giorni rimasti`), profileUntil: "Attivo fino al",
    successTitle: "Christmas Pack attivato", successText: (d) => `Hai accesso Premium fino al ${d}. Nessun rinnovo automatico.`,
    opensOn: (d) => `Disponibile dal ${d}`, notYet: "Acquisto non ancora disponibile", unavailable: "Le informazioni sull'offerta non sono al momento disponibili. Riprova tra qualche istante: questa pagina si aggiorna da sola.",
    errors: { PROMO_NOT_ACTIVE: "L'offerta non è attualmente disponibile.", NOT_ELIGIBLE: "Non puoi acquistare questa offerta con il tuo account.", CHECKOUT_ALREADY_IN_PROGRESS: "Hai già un pagamento in corso: riprova tra qualche istante.", CHECKOUT_STATE_UNCERTAIN: "Stato del pagamento incerto: riprova tra poco, non verrai addebitato due volte.", GENERIC: "Non è stato possibile aprire il pagamento. Nessun addebito è stato effettuato." },
    reasons: { already_premium: "Hai già Premium attivo.", subscription_in_progress: "Hai un abbonamento in corso.", organization_access: "Il tuo accesso è gestito da un'organizzazione.", already_purchased: "Hai già utilizzato il Christmas Pack con questo account.", certification_already_owned: "Possiedi già un accesso a questa certificazione." },
    pricingTitle: "Offerta di Natale", pricingText: "30 giorni di Premium su tutta la piattaforma, guide e mappe della certificazione scelta. Pagamento unico.", soldWindow: "Disponibile dal 19 al 31 dicembre 2026.",
  },
  en: {
    name: "Christmas Pack", badge: "Christmas offer", bannerTitle: "Christmas Pack: 30 days of Premium for {price}",
    bannerText: "Dive deep into your certification over the holidays. One-off payment, no renewal.", cta: "See the offer", learn: "Details",
    heroTitle: "Christmas Pack: 30 days of Premium across the platform",
    heroText: "A single payment of {price}: 30 days of Premium access across the platform, plus guide and map downloads for the certification you choose.",
    includes: ["All Premium features across the platform for 30 days", "Guide and map downloads for your chosen certification", "One-off payment: no automatic renewal", "You can still buy permanent access to the certification later"],
    scope: "Downloadable guides and maps are those of the single certification you choose at purchase.", noRenew: "No automatic renewal: nothing will be charged when it ends.",
    chooseCert: "Choose your certification", chooseHint: "Pick the certification whose guides and maps you want to download.", chooseContinue: "Choose and continue", buy: (c) => `Buy Christmas Pack — ${c}`,
    endsIn: "Offer ends in", startsIn: "Offer starts in", d: "days", h: "hrs", m: "min", s: "sec", ended: "Offer ended.",
    loginFirst: "Sign in to buy", terms: "One Christmas Pack per account. Not available with active Premium or an ongoing subscription. The 30 days start at activation.",
    cardTitle: (c) => `Christmas Pack for ${c}`, cardText: "30 days of Premium plus this certification's guides and maps.", permanent: "Prefer permanent access to this certification?", permanentCta: "See the permanent package",
    profileTitle: "Christmas Pack", profileLeft: (n) => (n === 1 ? "1 day left" : `${n} days left`), profileUntil: "Active until",
    successTitle: "Christmas Pack activated", successText: (d) => `You have Premium access until ${d}. No automatic renewal.`,
    opensOn: (d) => `Available from ${d}`, notYet: "Not yet available to buy", unavailable: "Offer information is temporarily unavailable. Please try again shortly: this page refreshes by itself.",
    errors: { PROMO_NOT_ACTIVE: "The offer is not currently available.", NOT_ELIGIBLE: "You can't buy this offer with your account.", CHECKOUT_ALREADY_IN_PROGRESS: "A payment is already in progress: try again in a moment.", CHECKOUT_STATE_UNCERTAIN: "Payment state uncertain: try again shortly, you won't be charged twice.", GENERIC: "We couldn't open the payment. You have not been charged." },
    reasons: { already_premium: "You already have active Premium.", subscription_in_progress: "You have an ongoing subscription.", organization_access: "Your access is managed by an organization.", already_purchased: "You have already used the Christmas Pack on this account.", certification_already_owned: "You already have access to this certification." },
    pricingTitle: "Christmas offer", pricingText: "30 days of Premium across the platform, plus guides and maps for your chosen certification. One-off payment.", soldWindow: "Available 19–31 December 2026.",
  },
  fr: {
    name: "Christmas Pack", badge: "Offre de Noël", bannerTitle: "Christmas Pack : 30 jours de Premium pour {price}",
    bannerText: "Préparez votre certification pendant les fêtes. Paiement unique, sans renouvellement.", cta: "Découvrir l'offre", learn: "Détails",
    heroTitle: "Christmas Pack : 30 jours de Premium sur toute la plateforme",
    heroText: "Un seul paiement de {price} : 30 jours d'accès Premium sur toute la plateforme et téléchargement des guides et cartes de la certification choisie.",
    includes: ["Toutes les fonctionnalités Premium sur la plateforme pendant 30 jours", "Téléchargement des guides et cartes de la certification choisie", "Paiement unique : aucun renouvellement automatique", "Vous pourrez toujours acheter ensuite l'accès permanent à la certification"],
    scope: "Les guides et cartes téléchargeables sont ceux de la seule certification choisie à l'achat.", noRenew: "Aucun renouvellement automatique : rien ne sera débité à l'échéance.",
    chooseCert: "Choisissez la certification", chooseHint: "Sélectionnez la certification dont vous voulez télécharger guides et cartes.", chooseContinue: "Choisir et continuer", buy: (c) => `Acheter le Christmas Pack — ${c}`,
    endsIn: "L'offre se termine dans", startsIn: "L'offre commence dans", d: "jours", h: "h", m: "min", s: "s", ended: "Offre terminée.",
    loginFirst: "Connectez-vous pour acheter", terms: "Un Christmas Pack par compte. Indisponible avec un Premium actif ou un abonnement en cours. Les 30 jours commencent à l'activation.",
    cardTitle: (c) => `Christmas Pack pour ${c}`, cardText: "30 jours de Premium et les guides et cartes de cette certification.", permanent: "Vous préférez l'accès permanent à cette certification ?", permanentCta: "Voir le pack permanent",
    profileTitle: "Christmas Pack", profileLeft: (n) => (n === 1 ? "1 jour restant" : `${n} jours restants`), profileUntil: "Actif jusqu'au",
    successTitle: "Christmas Pack activé", successText: (d) => `Vous avez l'accès Premium jusqu'au ${d}. Aucun renouvellement automatique.`,
    opensOn: (d) => `Disponible à partir du ${d}`, notYet: "Achat pas encore disponible", unavailable: "Les informations sur l'offre sont momentanément indisponibles. Réessayez dans un instant : cette page se met à jour toute seule.",
    errors: { PROMO_NOT_ACTIVE: "L'offre n'est pas disponible actuellement.", NOT_ELIGIBLE: "Vous ne pouvez pas acheter cette offre avec votre compte.", CHECKOUT_ALREADY_IN_PROGRESS: "Un paiement est déjà en cours : réessayez dans un instant.", CHECKOUT_STATE_UNCERTAIN: "État du paiement incertain : réessayez bientôt, vous ne serez pas débité deux fois.", GENERIC: "Impossible d'ouvrir le paiement. Aucun débit n'a été effectué." },
    reasons: { already_premium: "Vous avez déjà un Premium actif.", subscription_in_progress: "Vous avez un abonnement en cours.", organization_access: "Votre accès est géré par une organisation.", already_purchased: "Vous avez déjà utilisé le Christmas Pack avec ce compte.", certification_already_owned: "Vous avez déjà accès à cette certification." },
    pricingTitle: "Offre de Noël", pricingText: "30 jours de Premium sur toute la plateforme, guides et cartes de la certification choisie. Paiement unique.", soldWindow: "Disponible du 19 au 31 décembre 2026.",
  },
  es: {
    name: "Christmas Pack", badge: "Oferta de Navidad", bannerTitle: "Christmas Pack: 30 días de Premium por {price}",
    bannerText: "Prepara a fondo tu certificación durante las fiestas. Pago único, sin renovación.", cta: "Ver la oferta", learn: "Detalles",
    heroTitle: "Christmas Pack: 30 días de Premium en toda la plataforma",
    heroText: "Un único pago de {price}: 30 días de acceso Premium en toda la plataforma y descarga de guías y mapas de la certificación que elijas.",
    includes: ["Todas las funciones Premium en toda la plataforma durante 30 días", "Descarga de guías y mapas de la certificación elegida", "Pago único: sin renovación automática", "Después podrás comprar igualmente el acceso permanente a la certificación"],
    scope: "Las guías y mapas descargables son los de la única certificación que elijas al comprar.", noRenew: "Sin renovación automática: no se cobrará nada al finalizar.",
    chooseCert: "Elige la certificación", chooseHint: "Selecciona la certificación cuyas guías y mapas quieres descargar.", chooseContinue: "Elige y continúa", buy: (c) => `Comprar Christmas Pack — ${c}`,
    endsIn: "La oferta termina en", startsIn: "La oferta empieza en", d: "días", h: "h", m: "min", s: "s", ended: "Oferta terminada.",
    loginFirst: "Inicia sesión para comprar", terms: "Un Christmas Pack por cuenta. No disponible con Premium activo o suscripción en curso. Los 30 días empiezan en la activación.",
    cardTitle: (c) => `Christmas Pack para ${c}`, cardText: "30 días de Premium y las guías y mapas de esta certificación.", permanent: "¿Prefieres el acceso permanente a esta certificación?", permanentCta: "Ver el paquete permanente",
    profileTitle: "Christmas Pack", profileLeft: (n) => (n === 1 ? "queda 1 día" : `quedan ${n} días`), profileUntil: "Activo hasta el",
    successTitle: "Christmas Pack activado", successText: (d) => `Tienes acceso Premium hasta el ${d}. Sin renovación automática.`,
    opensOn: (d) => `Disponible desde el ${d}`, notYet: "Compra aún no disponible", unavailable: "La información de la oferta no está disponible por ahora. Inténtalo de nuevo en un momento: esta página se actualiza sola.",
    errors: { PROMO_NOT_ACTIVE: "La oferta no está disponible ahora.", NOT_ELIGIBLE: "No puedes comprar esta oferta con tu cuenta.", CHECKOUT_ALREADY_IN_PROGRESS: "Ya hay un pago en curso: inténtalo de nuevo en un momento.", CHECKOUT_STATE_UNCERTAIN: "Estado del pago incierto: inténtalo en breve, no se te cobrará dos veces.", GENERIC: "No se pudo abrir el pago. No se ha cobrado nada." },
    reasons: { already_premium: "Ya tienes Premium activo.", subscription_in_progress: "Tienes una suscripción en curso.", organization_access: "Tu acceso lo gestiona una organización.", already_purchased: "Ya has usado el Christmas Pack con esta cuenta.", certification_already_owned: "Ya tienes acceso a esta certificación." },
    pricingTitle: "Oferta de Navidad", pricingText: "30 días de Premium en toda la plataforma, guías y mapas de la certificación elegida. Pago único.", soldWindow: "Disponible del 19 al 31 de diciembre de 2026.",
  },
};
