// src/lib/legal/purchase-withdrawal-notice.ts
// Informativa precontrattuale sul recesso accanto ai pulsanti di acquisto di Premium, Dolphin e Octopus
// (art. 49, c. 1, lett. h, Codice del consumo). Sono servizi digitali: NON si applica la perdita del recesso
// prevista per il download dei PDF, e qui non si chiede alcuna rinuncia. Testi da far verificare a un legale.

import type { Locale } from "@/lib/paths";

/** subscription = Premium (con rinnovo automatico); package = Dolphin/Octopus (pagamento unico). */
export type PurchaseKind = "subscription" | "package";

type Copy = {
  title: string;
  right: Record<PurchaseKind, string>;
  difference: Record<PurchaseKind, string>;
  compact: Record<PurchaseKind, string>;
  terms: string;
  /** Etichetta dell'accordion che apre il testo completo sul recesso. */
  summary: string;
};

export const PURCHASE_NOTICE: Record<Locale, Copy> = {
  it: {
    title: "Diritto di recesso",
    right: {
      subscription: "Se acquisti come consumatore hai 14 giorni dalla conclusione del contratto per recedere senza indicare il motivo, anche se hai già iniziato a usare Premium. Rimborsiamo quanto dovuto, con lo stesso mezzo di pagamento, entro 14 giorni da quando ci informi.",
      package: "Se acquisti come consumatore hai 14 giorni dalla conclusione del contratto per recedere senza indicare il motivo, anche se hai già iniziato a usare il pacchetto. Rimborsiamo quanto dovuto, con lo stesso mezzo di pagamento, entro 14 giorni da quando ci informi.",
    },
    difference: {
      subscription: "Il recesso è diverso dalla disdetta del rinnovo automatico, che ferma solo i prossimi addebiti.",
      package: "È un pagamento unico senza rinnovo automatico: non c'è alcun rinnovo da disdire.",
    },
    compact: {
      subscription: "14 giorni per recedere: non è la disdetta del rinnovo.",
      package: "14 giorni per recedere dal contratto.",
    },
    terms: "Condizioni di vendita e modulo di recesso",
    summary: "Condizioni di recesso",
  },
  en: {
    title: "Right of withdrawal",
    right: {
      subscription: "If you buy as a consumer, you have 14 days from the conclusion of the contract to withdraw without giving a reason, even if you have already started using Premium. We refund the amount due, using the same means of payment, within 14 days of being informed.",
      package: "If you buy as a consumer, you have 14 days from the conclusion of the contract to withdraw without giving a reason, even if you have already started using the package. We refund the amount due, using the same means of payment, within 14 days of being informed.",
    },
    difference: {
      subscription: "Withdrawal is not the same as cancelling automatic renewal, which only stops future charges.",
      package: "This is a one-off payment with no automatic renewal: there is no renewal to cancel.",
    },
    compact: {
      subscription: "14 days to withdraw: not the same as cancelling renewal.",
      package: "14 days to withdraw from the contract.",
    },
    terms: "Terms of sale and withdrawal form",
    summary: "Withdrawal conditions",
  },
  fr: {
    title: "Droit de rétractation",
    right: {
      subscription: "Si vous achetez en tant que consommateur, vous disposez de 14 jours à compter de la conclusion du contrat pour vous rétracter sans motif, même si vous avez déjà commencé à utiliser Premium. Nous remboursons les sommes dues, avec le même moyen de paiement, dans les 14 jours suivant la date à laquelle vous nous informez.",
      package: "Si vous achetez en tant que consommateur, vous disposez de 14 jours à compter de la conclusion du contrat pour vous rétracter sans motif, même si vous avez déjà commencé à utiliser le pack. Nous remboursons les sommes dues, avec le même moyen de paiement, dans les 14 jours suivant la date à laquelle vous nous informez.",
    },
    difference: {
      subscription: "La rétractation n'est pas la résiliation du renouvellement automatique, qui arrête seulement les prochains prélèvements.",
      package: "Il s'agit d'un paiement unique sans renouvellement automatique : il n'y a aucun renouvellement à résilier.",
    },
    compact: {
      subscription: "14 jours pour vous rétracter : ce n'est pas la résiliation.",
      package: "14 jours pour vous rétracter du contrat.",
    },
    terms: "Conditions de vente et formulaire de rétractation",
    summary: "Conditions de rétractation",
  },
  es: {
    title: "Derecho de desistimiento",
    right: {
      subscription: "Si compras como consumidor, tienes 14 días desde la celebración del contrato para desistir sin indicar el motivo, aunque ya hayas empezado a usar Premium. Reembolsamos lo que corresponda, con el mismo medio de pago, en un plazo de 14 días desde que nos informes.",
      package: "Si compras como consumidor, tienes 14 días desde la celebración del contrato para desistir sin indicar el motivo, aunque ya hayas empezado a usar el paquete. Reembolsamos lo que corresponda, con el mismo medio de pago, en un plazo de 14 días desde que nos informes.",
    },
    difference: {
      subscription: "El desistimiento no es la cancelación de la renovación automática, que solo detiene los próximos cargos.",
      package: "Es un pago único sin renovación automática: no hay ninguna renovación que cancelar.",
    },
    compact: {
      subscription: "14 días para desistir: no es cancelar la renovación.",
      package: "14 días para desistir del contrato.",
    },
    terms: "Condiciones de venta y formulario de desistimiento",
    summary: "Condiciones de desistimiento",
  },
};

export const withdrawalTermsAnchor = (lang: Locale) =>
  `${{ it: "/it/termini", en: "/terms", fr: "/fr/terms", es: "/es/terms" }[lang]}#withdrawal`;
