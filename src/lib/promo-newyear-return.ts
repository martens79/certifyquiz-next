// Pagine di ritorno da Stripe Checkout (conferma / annullamento) di Happy New Year 2027, in 4 lingue.
// Queste pagine NON dipendono dal kill switch della campagna: chi ha gia' pagato deve poter vedere sempre il proprio stato.
import type { Locale } from "@/lib/paths";

export const NEWYEAR_RETURN_PATH: Record<"confirmed" | "cancelled", Record<Locale, string>> = {
  confirmed: { en: "/happy-new-year/confirmed", it: "/it/buon-anno/confermato", fr: "/fr/bonne-annee/confirme", es: "/es/feliz-ano-nuevo/confirmado" },
  cancelled: { en: "/happy-new-year/cancelled", it: "/it/buon-anno/annullato", fr: "/fr/bonne-annee/annule", es: "/es/feliz-ano-nuevo/cancelado" },
};
/** Stato mostrato dalla pagina di conferma, calcolato SOLO dallo stato del ledger server (mai dall'URL). */
export type ReturnView = "checking" | "confirmed" | "delayed" | "refunded" | "signin";
export function viewFromStatus(st: { enrolled?: boolean; paymentState?: string; entitlementState?: string; accessEndsAt?: number } | null): ReturnView {
  if (!st || !st.enrolled) return "checking";
  if (st.paymentState === "refunded" || st.paymentState === "dispute_lost" || st.entitlementState === "revoked") return "refunded";
  if (["paid", "partially_refunded", "disputed", "dispute_won"].includes(String(st.paymentState)) && st.entitlementState === "granted" && st.accessEndsAt) return "confirmed";
  return "checking";
}

type RC = {
  confirmedTitle: string; confirmedText: string; checkingTitle: string; checkingText: string; delayedTitle: string; delayedText: string; refundedTitle: string; refundedText: string;
  signinTitle: string; signinText: string; signin: string; accessUntil: string; nextRenewal: string; renewalOf: string; noChargeWhileDays: string; manage: string; start: string;
  cancelledTitle: string; cancelledText: string; retry: string; home: string;
};
export const NY_RETURN_COPY: Record<Locale, RC> = {
  it: {
    confirmedTitle: "Pagamento confermato: Premium attivo", confirmedText: "Grazie! Il pagamento è stato verificato e il tuo accesso Premium è attivo.", checkingTitle: "Stiamo verificando il pagamento…",
    checkingText: "Non chiudere la pagina e non pagare di nuovo: l'accesso viene attivato solo dopo la conferma del pagamento da parte di Stripe.", delayedTitle: "Verifica in corso",
    delayedText: "La conferma sta richiedendo più del previsto. Non è necessario pagare di nuovo: l'accesso verrà attivato automaticamente appena il pagamento è confermato. Controlla il tuo profilo tra qualche minuto.",
    refundedTitle: "Acquisto non attivo", refundedText: "Questo acquisto risulta rimborsato o contestato e l'accesso della promozione non è attivo. I tuoi altri acquisti non sono interessati.",
    signinTitle: "Accedi per vedere lo stato", signinText: "Accedi al tuo account per verificare lo stato dell'acquisto.", signin: "Accedi", accessUntil: "Accesso Premium incluso fino al", nextRenewal: "Primo rinnovo ordinario il", renewalOf: "importo",
    noChargeWhileDays: "I giorni residui del tuo Christmas Pack sono stati aggiunti in coda: nessun addebito finché restano giorni.", manage: "Gestisci o disdici dal profilo", start: "Vai ai quiz",
    cancelledTitle: "Pagamento annullato", cancelledText: "Non è stato effettuato alcun addebito e nessun accesso è stato modificato. Puoi riprovare quando vuoi finché l'offerta è valida.", retry: "Torna all'offerta", home: "Vai alla home",
  },
  en: {
    confirmedTitle: "Payment confirmed: Premium is active", confirmedText: "Thank you! Your payment has been verified and your Premium access is active.", checkingTitle: "Verifying your payment…",
    checkingText: "Please keep this page open and do not pay again: access is only activated after Stripe confirms the payment.", delayedTitle: "Verification in progress",
    delayedText: "Confirmation is taking longer than expected. You do not need to pay again: access will be activated automatically as soon as the payment is confirmed. Check your profile in a few minutes.",
    refundedTitle: "Purchase not active", refundedText: "This purchase was refunded or disputed and the promotional access is not active. Your other purchases are not affected.",
    signinTitle: "Sign in to see the status", signinText: "Sign in to your account to check the status of your purchase.", signin: "Sign in", accessUntil: "Premium access included until", nextRenewal: "First ordinary renewal on", renewalOf: "amount",
    noChargeWhileDays: "The remaining days of your Christmas Pack were added at the end: no charge while days remain.", manage: "Manage or cancel from your profile", start: "Go to quizzes",
    cancelledTitle: "Payment cancelled", cancelledText: "You have not been charged and no access was changed. You can try again any time while the offer is valid.", retry: "Back to the offer", home: "Go to home",
  },
  fr: {
    confirmedTitle: "Paiement confirmé : Premium actif", confirmedText: "Merci ! Votre paiement a été vérifié et votre accès Premium est actif.", checkingTitle: "Vérification du paiement…",
    checkingText: "Gardez cette page ouverte et ne payez pas à nouveau : l'accès n'est activé qu'après la confirmation du paiement par Stripe.", delayedTitle: "Vérification en cours",
    delayedText: "La confirmation prend plus de temps que prévu. Inutile de payer à nouveau : l'accès sera activé automatiquement dès que le paiement sera confirmé. Consultez votre profil dans quelques minutes.",
    refundedTitle: "Achat non actif", refundedText: "Cet achat a été remboursé ou contesté et l'accès promotionnel n'est pas actif. Vos autres achats ne sont pas concernés.",
    signinTitle: "Connectez-vous pour voir le statut", signinText: "Connectez-vous à votre compte pour vérifier le statut de votre achat.", signin: "Se connecter", accessUntil: "Accès Premium inclus jusqu'au", nextRenewal: "Premier renouvellement ordinaire le", renewalOf: "montant",
    noChargeWhileDays: "Les jours restants de votre Christmas Pack ont été ajoutés à la fin : aucun prélèvement tant qu'il reste des jours.", manage: "Gérer ou résilier depuis le profil", start: "Aller aux quiz",
    cancelledTitle: "Paiement annulé", cancelledText: "Aucun prélèvement n'a été effectué et aucun accès n'a été modifié. Vous pouvez réessayer à tout moment tant que l'offre est valable.", retry: "Retour à l'offre", home: "Aller à l'accueil",
  },
  es: {
    confirmedTitle: "Pago confirmado: Premium activo", confirmedText: "¡Gracias! Tu pago ha sido verificado y tu acceso Premium está activo.", checkingTitle: "Verificando tu pago…",
    checkingText: "Mantén esta página abierta y no pagues de nuevo: el acceso solo se activa cuando Stripe confirma el pago.", delayedTitle: "Verificación en curso",
    delayedText: "La confirmación está tardando más de lo previsto. No necesitas pagar de nuevo: el acceso se activará automáticamente en cuanto se confirme el pago. Revisa tu perfil en unos minutos.",
    refundedTitle: "Compra no activa", refundedText: "Esta compra fue reembolsada o disputada y el acceso promocional no está activo. Tus otras compras no se ven afectadas.",
    signinTitle: "Inicia sesión para ver el estado", signinText: "Inicia sesión en tu cuenta para consultar el estado de tu compra.", signin: "Iniciar sesión", accessUntil: "Acceso Premium incluido hasta el", nextRenewal: "Primera renovación ordinaria el", renewalOf: "importe",
    noChargeWhileDays: "Los días restantes de tu Christmas Pack se añadieron al final: sin cargo mientras queden días.", manage: "Gestionar o cancelar desde el perfil", start: "Ir a los cuestionarios",
    cancelledTitle: "Pago cancelado", cancelledText: "No se ha realizado ningún cargo y no se modificó ningún acceso. Puedes intentarlo de nuevo cuando quieras mientras la oferta sea válida.", retry: "Volver a la oferta", home: "Ir al inicio",
  },
};
