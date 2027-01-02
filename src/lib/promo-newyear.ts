// src/lib/promo-newyear.ts
// Happy New Year 2027: testi, percorsi e helper. Prezzo, rinnovo e finestra arrivano SEMPRE dal server (/billing/newyear/offer):
// qui non c'e' alcun importo o data "di fallback". Se il server non conferma l'offerta, nessun prezzo e nessun pulsante vengono mostrati.
import type { Locale } from "@/lib/paths";

export const NEWYEAR_CAMPAIGN = "new-year-2027";
export const NEWYEAR_PATH: Record<Locale, string> = { en: "/happy-new-year", it: "/it/buon-anno", fr: "/fr/bonne-annee", es: "/es/feliz-ano-nuevo" };

export type NewYearOffer = {
  campaign: string; state: "active" | "upcoming" | "ended" | "disabled"; enabled: boolean; available: boolean; startsAt: number; endsAt: number; serverNow: number;
  amountMinor?: number; ordinaryAmountMinor?: number; currency?: string; months?: number;
  terms?: { headline: string; renewal: string; cancel: string; purchaseLimit?: string; short: string; text: string };
};
export type NewYearStatus = {
  enrolled: boolean; paymentState?: string; scheduleState?: string; entitlementState?: string; cohort?: string; cancelRequested?: boolean; cancelDone?: boolean;
  accessEndsAt?: number; firstRenewalAt?: number | null; renewalAmountMinor?: number | null; residualSeconds?: number; terms?: NewYearOffer["terms"];
};

export function formatMoney(amountMinor: number, currency: string, lang: Locale): string {
  return new Intl.NumberFormat(lang, { style: "currency", currency }).format(amountMinor / 100);
}
export function formatDate(ms: number, lang: Locale): string {
  const tag = { it: "it-IT", en: "en-GB", fr: "fr-FR", es: "es-ES" }[lang];
  return new Intl.DateTimeFormat(tag, { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" }).format(new Date(ms));
}
/** L'offerta e' mostrabile (prezzo + pulsante) solo se il server la dichiara disponibile E fornisce le condizioni di rinnovo. */
export function offerIsPurchasable(o: NewYearOffer | null | undefined): o is NewYearOffer & { amountMinor: number; terms: NonNullable<NewYearOffer["terms"]> } {
  return !!o && o.available === true && o.state === "active" && Number.isFinite(o.amountMinor) && !!o.terms && !!o.terms.renewal && !!o.terms.cancel;
}
export const isCheckoutUrl = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && x.hostname === "checkout.stripe.com"; } catch { return false; } };

type Copy = {
  name: string; badge: string; bannerTitle: string; bannerText: string; cta: string; learn: string; heroTitle: string; heroText: string;
  includes: string[]; buy: string; loginFirst: string; resume: string; endsOn: string; unavailable: string; notYet: string; ended: string;
  legalTitle: string; legalText: string; purchaseLimit: string; profileTitle: string; accessUntil: string; nextRenewal: string; noRenewalLeft: string; cancelCta: string; cancelConfirm: string;
  cancelDone: string; cancelWorking: string; portalCta: string; christmasNote: string; successTitle: string; successText: string;
  reasons: Record<string, string>; errors: Record<string, string>;
};
export const NY_COPY: Record<Locale, Copy> = {
  it: {
    purchaseLimit: "Offerta acquistabile una sola volta per account, anche dopo un rimborso. Un pagamento non riuscito non consuma l’offerta.",
    name: "Happy New Year 2027", badge: "Offerta di inizio anno", bannerTitle: "Happy New Year 2027: 2 mesi di Premium al prezzo di 1",
    bannerText: "Parti con il piede giusto nel nuovo anno: due mesi di Premium a {price}, il prezzo di un solo mese.", cta: "Scopri l'offerta", learn: "Dettagli",
    heroTitle: "Nuovo anno, nuova carriera: 2 mesi di Premium al prezzo di 1",
    heroText: "Paghi {price} oggi e hai Premium per due mesi. Tutte le funzionalità Premium su tutta la piattaforma, senza trial e senza sconti nascosti.",
    includes: ["Quiz e spiegazioni Premium su tutta la piattaforma", "Due mesi di accesso al prezzo di un mese ordinario", "Disdici quando vuoi dal tuo profilo: mantieni i giorni pagati", "Nessuna sorpresa: il rinnovo è indicato qui sotto, prima del pagamento"],
    buy: "Attiva 2 mesi di Premium", loginFirst: "Accedi per attivare", resume: "Riprendi il pagamento", endsOn: "Offerta valida fino al", unavailable: "L'offerta non è disponibile in questo momento.",
    notYet: "L'offerta non è ancora iniziata.", ended: "Offerta terminata.", legalTitle: "Condizioni di rinnovo", legalText: "Abbonamento con rinnovo automatico: leggi le condizioni qui sopra prima di pagare.",
    profileTitle: "Happy New Year 2027", accessUntil: "Accesso Premium incluso fino al", nextRenewal: "Primo rinnovo ordinario il", noRenewalLeft: "Disdetta registrata: nessun rinnovo verrà addebitato.",
    cancelCta: "Disdici il rinnovo", cancelConfirm: "Confermi la disdetta? Mantieni l'accesso fino alla data indicata e non pagherai alcun rinnovo.", cancelDone: "Disdetta registrata.", cancelWorking: "Disdetta in corso…",
    portalCta: "Metodo di pagamento e fatture", christmasNote: "I giorni residui del tuo Christmas Pack sono stati aggiunti in coda: nessun addebito finché restano giorni.",
    successTitle: "Premium attivato", successText: "Il tuo accesso Premium è attivo. Puoi gestire o disdire il rinnovo dal tuo profilo.",
    reasons: { SUBSCRIPTION_ACTIVE: "Hai già un abbonamento Premium attivo.", TRIAL_ACTIVE: "Hai una prova gratuita in corso.", PAYMENT_ISSUE: "Hai un pagamento da regolarizzare: aggiornalo dal profilo.", BUSINESS_ACCESS: "Il tuo accesso è gestito da un'organizzazione.", OFFER_ALREADY_USED: "Hai già utilizzato questa offerta con il tuo account.", CHRISTMAS_COHORT_BLOCKED: "Per il tuo account l'offerta non è ancora disponibile: nessun addebito è stato effettuato.", ACCOUNT_NOT_FOUND: "Account non trovato." },
    errors: { OFFER_DISABLED: "L'offerta non è disponibile.", OFFER_NOT_ACTIVE: "L'offerta non è attualmente disponibile.", PAYMENT_PENDING: "Il pagamento è in elaborazione: riprova tra poco.", OFFER_CHECKOUT_BUSY: "Operazione in corso: riprova tra qualche istante.", LEDGER_NOT_READY: "Servizio non ancora disponibile.", GENERIC: "Non è stato possibile aprire il pagamento. Nessun addebito è stato effettuato." },
  },
  en: {
    purchaseLimit: "This offer can be purchased only once per account, even after a refund. An unsuccessful payment does not use up the offer.",
    name: "Happy New Year 2027", badge: "New Year offer", bannerTitle: "Happy New Year 2027: 2 months of Premium for the price of 1",
    bannerText: "Start the year right: two months of Premium for {price}, the price of a single month.", cta: "See the offer", learn: "Details",
    heroTitle: "New year, new career: 2 months of Premium for the price of 1",
    heroText: "Pay {price} today and get Premium for two months. All Premium features across the platform, with no trial and no hidden discounts.",
    includes: ["Premium quizzes and explanations across the platform", "Two months of access at the price of one ordinary month", "Cancel any time from your profile: you keep the days you paid for", "No surprises: renewal terms are shown below, before you pay"],
    buy: "Get 2 months of Premium", loginFirst: "Sign in to continue", resume: "Resume payment", endsOn: "Offer valid until", unavailable: "The offer is not available right now.",
    notYet: "The offer has not started yet.", ended: "Offer ended.", legalTitle: "Renewal terms", legalText: "Subscription with automatic renewal: read the terms above before paying.",
    profileTitle: "Happy New Year 2027", accessUntil: "Premium access included until", nextRenewal: "First ordinary renewal on", noRenewalLeft: "Cancellation recorded: no renewal will be charged.",
    cancelCta: "Cancel renewal", cancelConfirm: "Confirm cancellation? You keep access until the date shown and no renewal will be charged.", cancelDone: "Cancellation recorded.", cancelWorking: "Cancelling…",
    portalCta: "Payment method and invoices", christmasNote: "The remaining days of your Christmas Pack were added at the end: no charge while days remain.",
    successTitle: "Premium activated", successText: "Your Premium access is active. You can manage or cancel the renewal from your profile.",
    reasons: { SUBSCRIPTION_ACTIVE: "You already have an active Premium subscription.", TRIAL_ACTIVE: "You have a free trial in progress.", PAYMENT_ISSUE: "A payment needs attention: update it from your profile.", BUSINESS_ACCESS: "Your access is managed by an organization.", OFFER_ALREADY_USED: "You have already used this offer with your account.", CHRISTMAS_COHORT_BLOCKED: "The offer is not yet available for your account: you have not been charged.", ACCOUNT_NOT_FOUND: "Account not found." },
    errors: { OFFER_DISABLED: "The offer is not available.", OFFER_NOT_ACTIVE: "The offer is not currently available.", PAYMENT_PENDING: "Your payment is being processed: try again shortly.", OFFER_CHECKOUT_BUSY: "Operation in progress: try again in a moment.", LEDGER_NOT_READY: "Service not available yet.", GENERIC: "We could not open the payment page. You have not been charged." },
  },
  fr: {
    purchaseLimit: "Offre achetable une seule fois par compte, même après un remboursement. Un paiement échoué ne consomme pas l’offre.",
    name: "Happy New Year 2027", badge: "Offre de nouvelle année", bannerTitle: "Happy New Year 2027 : 2 mois de Premium pour le prix d'1",
    bannerText: "Bien démarrer l'année : deux mois de Premium pour {price}, le prix d'un seul mois.", cta: "Découvrir l'offre", learn: "Détails",
    heroTitle: "Nouvelle année, nouvelle carrière : 2 mois de Premium pour le prix d'1",
    heroText: "Payez {price} aujourd'hui et profitez du Premium pendant deux mois. Toutes les fonctions Premium sur toute la plateforme, sans essai ni remise cachée.",
    includes: ["Quiz et explications Premium sur toute la plateforme", "Deux mois d'accès au prix d'un mois ordinaire", "Résiliez à tout moment depuis votre profil : vous gardez les jours payés", "Aucune surprise : les conditions de renouvellement sont indiquées ci-dessous, avant le paiement"],
    buy: "Activer 2 mois de Premium", loginFirst: "Connectez-vous pour continuer", resume: "Reprendre le paiement", endsOn: "Offre valable jusqu'au", unavailable: "L'offre n'est pas disponible pour le moment.",
    notYet: "L'offre n'a pas encore commencé.", ended: "Offre terminée.", legalTitle: "Conditions de renouvellement", legalText: "Abonnement à renouvellement automatique : lisez les conditions ci-dessus avant de payer.",
    profileTitle: "Happy New Year 2027", accessUntil: "Accès Premium inclus jusqu'au", nextRenewal: "Premier renouvellement ordinaire le", noRenewalLeft: "Résiliation enregistrée : aucun renouvellement ne sera prélevé.",
    cancelCta: "Résilier le renouvellement", cancelConfirm: "Confirmer la résiliation ? Vous gardez l'accès jusqu'à la date indiquée et aucun renouvellement ne sera prélevé.", cancelDone: "Résiliation enregistrée.", cancelWorking: "Résiliation en cours…",
    portalCta: "Moyen de paiement et factures", christmasNote: "Les jours restants de votre Christmas Pack ont été ajoutés à la fin : aucun prélèvement tant qu'il reste des jours.",
    successTitle: "Premium activé", successText: "Votre accès Premium est actif. Vous pouvez gérer ou résilier le renouvellement depuis votre profil.",
    reasons: { SUBSCRIPTION_ACTIVE: "Vous avez déjà un abonnement Premium actif.", TRIAL_ACTIVE: "Vous avez un essai gratuit en cours.", PAYMENT_ISSUE: "Un paiement doit être régularisé : mettez-le à jour depuis votre profil.", BUSINESS_ACCESS: "Votre accès est géré par une organisation.", OFFER_ALREADY_USED: "Vous avez déjà utilisé cette offre avec votre compte.", CHRISTMAS_COHORT_BLOCKED: "L'offre n'est pas encore disponible pour votre compte : aucun prélèvement n'a été effectué.", ACCOUNT_NOT_FOUND: "Compte introuvable." },
    errors: { OFFER_DISABLED: "L'offre n'est pas disponible.", OFFER_NOT_ACTIVE: "L'offre n'est pas disponible actuellement.", PAYMENT_PENDING: "Paiement en cours de traitement : réessayez dans un instant.", OFFER_CHECKOUT_BUSY: "Opération en cours : réessayez dans un instant.", LEDGER_NOT_READY: "Service pas encore disponible.", GENERIC: "Impossible d'ouvrir la page de paiement. Aucun prélèvement n'a été effectué." },
  },
  es: {
    purchaseLimit: "Oferta disponible una sola vez por cuenta, incluso tras un reembolso. Un pago fallido no consume la oferta.",
    name: "Happy New Year 2027", badge: "Oferta de Año Nuevo", bannerTitle: "Happy New Year 2027: 2 meses de Premium al precio de 1",
    bannerText: "Empieza bien el año: dos meses de Premium por {price}, el precio de un solo mes.", cta: "Ver la oferta", learn: "Detalles",
    heroTitle: "Año nuevo, nueva carrera: 2 meses de Premium al precio de 1",
    heroText: "Paga {price} hoy y disfruta de Premium durante dos meses. Todas las funciones Premium en toda la plataforma, sin prueba gratuita ni descuentos ocultos.",
    includes: ["Cuestionarios y explicaciones Premium en toda la plataforma", "Dos meses de acceso al precio de un mes ordinario", "Cancela cuando quieras desde tu perfil: conservas los días pagados", "Sin sorpresas: las condiciones de renovación se muestran abajo, antes de pagar"],
    buy: "Activar 2 meses de Premium", loginFirst: "Inicia sesión para continuar", resume: "Reanudar el pago", endsOn: "Oferta válida hasta el", unavailable: "La oferta no está disponible en este momento.",
    notYet: "La oferta aún no ha comenzado.", ended: "Oferta finalizada.", legalTitle: "Condiciones de renovación", legalText: "Suscripción con renovación automática: lee las condiciones anteriores antes de pagar.",
    profileTitle: "Happy New Year 2027", accessUntil: "Acceso Premium incluido hasta el", nextRenewal: "Primera renovación ordinaria el", noRenewalLeft: "Cancelación registrada: no se cobrará ninguna renovación.",
    cancelCta: "Cancelar la renovación", cancelConfirm: "¿Confirmas la cancelación? Conservas el acceso hasta la fecha indicada y no se cobrará ninguna renovación.", cancelDone: "Cancelación registrada.", cancelWorking: "Cancelando…",
    portalCta: "Método de pago y facturas", christmasNote: "Los días restantes de tu Christmas Pack se añadieron al final: sin cargo mientras queden días.",
    successTitle: "Premium activado", successText: "Tu acceso Premium está activo. Puedes gestionar o cancelar la renovación desde tu perfil.",
    reasons: { SUBSCRIPTION_ACTIVE: "Ya tienes una suscripción Premium activa.", TRIAL_ACTIVE: "Tienes una prueba gratuita en curso.", PAYMENT_ISSUE: "Hay un pago por regularizar: actualízalo desde tu perfil.", BUSINESS_ACCESS: "Tu acceso lo gestiona una organización.", OFFER_ALREADY_USED: "Ya has utilizado esta oferta con tu cuenta.", CHRISTMAS_COHORT_BLOCKED: "La oferta aún no está disponible para tu cuenta: no se ha realizado ningún cargo.", ACCOUNT_NOT_FOUND: "Cuenta no encontrada." },
    errors: { OFFER_DISABLED: "La oferta no está disponible.", OFFER_NOT_ACTIVE: "La oferta no está disponible actualmente.", PAYMENT_PENDING: "El pago se está procesando: inténtalo de nuevo en breve.", OFFER_CHECKOUT_BUSY: "Operación en curso: inténtalo de nuevo en un momento.", LEDGER_NOT_READY: "Servicio aún no disponible.", GENERIC: "No se pudo abrir la página de pago. No se ha realizado ningún cargo." },
  },
};
export const nyMetadata = (lang: Locale) => ({
  title: NY_COPY[lang].heroTitle + " — CertifyQuiz",
  robots: { index: false, follow: false },
  alternates: { canonical: (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "") + NEWYEAR_PATH[lang] },
});
