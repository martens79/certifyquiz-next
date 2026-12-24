// src/lib/withdrawal-consent.ts
// Consenso alla fornitura immediata di un contenuto digitale (guide e mappe PDF) e presa d'atto della perdita del
// recesso. NON si usa per abbonamenti e pacchetti.
//
// Il testo mostrato viene rimandato al backend, che lo accetta solo se identico al proprio
// (services/withdrawalConsent.js) e lo salva come prova. Cambiare un testo richiede una nuova versione in entrambi i
// repository; i test confrontano le stesse impronte SHA-256.

import type { Locale } from "@/lib/paths";

export const WITHDRAWAL_CONSENT_VERSION = "pdf-2026-11-30";

export const WITHDRAWAL_CONSENT_TEXTS: Record<Locale, string> = {
  it: "Chiedo espressamente che la fornitura del contenuto digitale inizi subito, durante il periodo di recesso di 14 giorni, e riconosco che con l'avvio del download perderò il diritto di recesso.",
  en: "I expressly request that the supply of the digital content begin immediately, during the 14-day withdrawal period, and I acknowledge that I will lose my right of withdrawal once the download starts.",
  fr: "Je demande expressément que la fourniture du contenu numérique commence immédiatement, pendant le délai de rétractation de 14 jours, et je reconnais que je perdrai mon droit de rétractation dès le début du téléchargement.",
  es: "Solicito expresamente que el suministro del contenido digital comience de inmediato, durante el plazo de desistimiento de 14 días, y reconozco que perderé mi derecho de desistimiento en cuanto comience la descarga.",
};

export const WITHDRAWAL_CONSENT_UI: Record<
  Locale,
  { terms: string; guarantee: string; required: string; outdated: string; proceed: string; cancel: string }
> = {
  it: {
    terms: "Condizioni di vendita e recesso",
    guarantee: "Restano i tuoi diritti se il file è difettoso o non conforme.",
    required: "Per procedere seleziona la casella qui sopra.",
    outdated: "Le condizioni sono state aggiornate. Ricarica la pagina e riprova.",
    proceed: "Procedi al pagamento",
    cancel: "Annulla",
  },
  en: {
    terms: "Terms of sale and withdrawal",
    guarantee: "Your rights if the file is faulty or not as described are unaffected.",
    required: "Tick the box above to continue.",
    outdated: "The terms have been updated. Reload the page and try again.",
    proceed: "Continue to payment",
    cancel: "Cancel",
  },
  fr: {
    terms: "Conditions de vente et rétractation",
    guarantee: "Vos droits en cas de fichier défectueux ou non conforme restent entiers.",
    required: "Cochez la case ci-dessus pour continuer.",
    outdated: "Les conditions ont été mises à jour. Rechargez la page et réessayez.",
    proceed: "Continuer vers le paiement",
    cancel: "Annuler",
  },
  es: {
    terms: "Condiciones de venta y desistimiento",
    guarantee: "Tus derechos si el archivo es defectuoso o no conforme no se ven afectados.",
    required: "Marca la casilla de arriba para continuar.",
    outdated: "Las condiciones se han actualizado. Recarga la página y vuelve a intentarlo.",
    proceed: "Continuar al pago",
    cancel: "Cancelar",
  },
};

/** Pagina dei termini nella lingua, ancorata alla sezione sugli acquisti di contenuti digitali. */
export const withdrawalTermsHref = (lang: Locale) =>
  `${{ it: "/it/termini", en: "/terms", fr: "/fr/terms", es: "/es/terms" }[lang]}#digital-content`;

/** Campo da inviare con la richiesta di checkout: solo dopo che il cliente ha selezionato la casella. */
export function withdrawalConsentPayload(lang: Locale) {
  return {
    accepted: true as const,
    version: WITHDRAWAL_CONSENT_VERSION,
    lang,
    text: WITHDRAWAL_CONSENT_TEXTS[lang],
  };
}

export const isWithdrawalConsentError = (code: unknown): code is "withdrawal_consent_required" | "withdrawal_consent_outdated" =>
  code === "withdrawal_consent_required" || code === "withdrawal_consent_outdated";
