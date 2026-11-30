// src/lib/legal/digital-content-terms.ts
// Sezione dei termini per l'acquisto singolo di guide e mappe PDF: recesso, conferma e garanzia di conformita'.
// Riguarda solo questi prodotti, non abbonamenti Premium e pacchetti. Indirizzo e partita IVA compaiono solo se
// configurati (SELLER_POSTAL_ADDRESS, SELLER_VAT_ID): non si inventano.

import type { Locale } from "@/lib/paths";

export type SellerDetails = { address?: string; vatId?: string };

export const SELLER_NAME = "Lorenzo Beux (CertifyQuiz)";
export const SELLER_EMAIL = "certifyquiz@gmail.com";

type Copy = {
  title: string;
  scope: string;
  seller: string;
  address: string;
  vat: string;
  delivery: string;
  withdrawalTitle: string;
  withdrawal: string[];
  guaranteeTitle: string;
  guarantee: string;
  formTitle: string;
  form: string;
};

const COPY: Record<Locale, Copy> = {
  it: {
    title: "Acquisto di guide e mappe PDF",
    scope: "Questa sezione riguarda l'acquisto singolo, con pagamento una tantum, di guide di studio e raccolte di mappe concettuali in formato PDF. Non si applica agli abbonamenti Premium né ai pacchetti per certificazione.",
    seller: "Venditore", address: "Indirizzo", vat: "Partita IVA",
    delivery: "Il prezzo mostrato prima del pagamento è il prezzo totale; non ci sono rinnovi. Il pagamento è gestito da Stripe. Dopo il pagamento il file si scarica dal proprio account e richiede un lettore PDF. Inviamo via email la conferma del contratto.",
    withdrawalTitle: "Diritto di recesso",
    withdrawal: [
      "Nei contratti conclusi online il consumatore ha in generale 14 giorni per recedere senza indicarne il motivo. Per un contenuto digitale non fornito su supporto materiale il diritto si perde quando inizia la fornitura, se prima del pagamento hai chiesto espressamente che iniziasse subito, hai riconosciuto di perdere così il recesso e ti abbiamo inviato la conferma su supporto durevole (art. 59, comma 1, lettera o, del Codice del consumo; art. 16, lettera m, della direttiva 2011/83/UE). Per i nostri PDF la fornitura inizia con il primo download.",
      `Prima del primo download puoi recedere entro 14 giorni dalla conclusione del contratto con la funzione «Recedere dal contratto qui» oppure scrivendo a ${SELLER_EMAIL}, anche con il modulo qui sotto. Rimborsiamo l'intero importo, con lo stesso mezzo di pagamento, entro 14 giorni dalla tua comunicazione. Lo stesso vale se il download è iniziato prima che ti fosse inviata la conferma.`,
    ],
    guaranteeTitle: "File difettoso o non conforme",
    guarantee: `Hai la garanzia legale di conformità: se il file è difettoso, non si apre, è incompleto o non corrisponde alla descrizione puoi ottenere il ripristino della conformità oppure, nei casi previsti dalla legge, la riduzione del prezzo o la risoluzione del contratto (artt. 135-octies e seguenti del Codice del consumo; direttiva (UE) 2019/770). La perdita del recesso e le limitazioni di responsabilità di questi termini non escludono né limitano questi diritti. Scrivi a ${SELLER_EMAIL}.`,
    formTitle: "Modulo tipo di recesso",
    form: `Destinatario: ${SELLER_NAME}, ${SELLER_EMAIL}\nCon la presente notifico il recesso dal mio contratto di fornitura del seguente contenuto digitale: ____\nOrdinato il: ____   Riferimento: ____\nNome del consumatore: ____\nIndirizzo del consumatore: ____\nData: ____   Firma (solo se il modulo è inviato su carta): ____`,
  },
  en: {
    title: "Buying PDF guides and concept maps",
    scope: "This section covers one-off purchases of study guides and concept map collections in PDF format. It does not apply to Premium subscriptions or certification packages.",
    seller: "Seller", address: "Address", vat: "VAT number",
    delivery: "The price shown before payment is the total price; there is no renewal. Payment is handled by Stripe. After payment you download the file from your account; a PDF reader is required. We send you the confirmation of the contract by email.",
    withdrawalTitle: "Right of withdrawal",
    withdrawal: [
      "For contracts concluded online, consumers generally have 14 days to withdraw without giving a reason. For digital content not supplied on a tangible medium, the right is lost once supply begins, if before payment you expressly asked for it to begin immediately, acknowledged that you thereby lose the right of withdrawal, and we sent you the confirmation on a durable medium (Article 16(m) of Directive 2011/83/EU and the national law implementing it). For our PDFs, supply begins with the first download.",
      `Before the first download you may withdraw within 14 days of the conclusion of the contract with the “Withdraw from contract here” function or by writing to ${SELLER_EMAIL}, if you wish using the form below. We refund the full amount, using the same means of payment, within 14 days of your notice. The same applies if the download started before the confirmation was sent to you.`,
    ],
    guaranteeTitle: "Faulty or non-conforming files",
    guarantee: `You benefit from the legal guarantee of conformity: if the file is faulty, does not open, is incomplete or does not match its description, you are entitled to have it brought into conformity or, in the cases provided by law, to a price reduction or termination of the contract (Directive (EU) 2019/770 and the national law implementing it). Losing the right of withdrawal, and the limitations of liability in these terms, do not exclude or limit these rights. Write to ${SELLER_EMAIL}.`,
    formTitle: "Model withdrawal form",
    form: `To: ${SELLER_NAME}, ${SELLER_EMAIL}\nI hereby give notice that I withdraw from my contract for the supply of the following digital content: ____\nOrdered on: ____   Reference: ____\nName of consumer: ____\nAddress of consumer: ____\nDate: ____   Signature (only if this form is notified on paper): ____`,
  },
  fr: {
    title: "Achat de guides et de cartes conceptuelles PDF",
    scope: "Cette section concerne l'achat unique, avec paiement ponctuel, de guides d'étude et de collections de cartes conceptuelles au format PDF. Elle ne s'applique ni aux abonnements Premium ni aux packs de certification.",
    seller: "Vendeur", address: "Adresse", vat: "Numéro de TVA",
    delivery: "Le prix affiché avant le paiement est le prix total ; il n'y a pas de renouvellement. Le paiement est géré par Stripe. Après le paiement, le fichier se télécharge depuis votre compte et nécessite un lecteur PDF. Nous vous envoyons la confirmation du contrat par e-mail.",
    withdrawalTitle: "Droit de rétractation",
    withdrawal: [
      "Pour les contrats conclus en ligne, le consommateur dispose en général de 14 jours pour se rétracter sans motif. Pour un contenu numérique non fourni sur un support matériel, ce droit est perdu dès que la fourniture commence, si avant le paiement vous avez demandé expressément qu'elle commence immédiatement, reconnu perdre ainsi votre droit de rétractation et si nous vous avons envoyé la confirmation sur un support durable (article 16, point m), de la directive 2011/83/UE et droit national de transposition). Pour nos PDF, la fourniture commence au premier téléchargement.",
      `Avant le premier téléchargement, vous pouvez vous rétracter dans les 14 jours suivant la conclusion du contrat avec la fonction « Renoncer au contrat ici » ou en écrivant à ${SELLER_EMAIL}, le cas échéant avec le formulaire ci-dessous. Nous remboursons la totalité, avec le même moyen de paiement, dans les 14 jours suivant votre notification. Il en va de même si le téléchargement a commencé avant l'envoi de la confirmation.`,
    ],
    guaranteeTitle: "Fichier défectueux ou non conforme",
    guarantee: `Vous bénéficiez de la garantie légale de conformité : si le fichier est défectueux, ne s'ouvre pas, est incomplet ou ne correspond pas à sa description, vous avez droit à sa mise en conformité ou, dans les cas prévus par la loi, à une réduction du prix ou à la résolution du contrat (directive (UE) 2019/770 et droit national de transposition). La perte du droit de rétractation et les limitations de responsabilité des présentes conditions n'excluent ni ne limitent ces droits. Écrivez à ${SELLER_EMAIL}.`,
    formTitle: "Modèle de formulaire de rétractation",
    form: `À l'attention de : ${SELLER_NAME}, ${SELLER_EMAIL}\nJe vous notifie par la présente ma rétractation du contrat de fourniture du contenu numérique suivant : ____\nCommandé le : ____   Référence : ____\nNom du consommateur : ____\nAdresse du consommateur : ____\nDate : ____   Signature (uniquement en cas de notification sur papier) : ____`,
  },
  es: {
    title: "Compra de guías y mapas conceptuales en PDF",
    scope: "Esta sección se refiere a la compra individual, con pago único, de guías de estudio y colecciones de mapas conceptuales en formato PDF. No se aplica a las suscripciones Premium ni a los paquetes por certificación.",
    seller: "Vendedor", address: "Dirección", vat: "NIF/IVA",
    delivery: "El precio mostrado antes del pago es el precio total; no hay renovaciones. El pago lo gestiona Stripe. Tras el pago, el archivo se descarga desde tu cuenta y requiere un lector de PDF. Te enviamos la confirmación del contrato por correo electrónico.",
    withdrawalTitle: "Derecho de desistimiento",
    withdrawal: [
      "En los contratos celebrados en línea, el consumidor dispone en general de 14 días para desistir sin indicar el motivo. En el caso de un contenido digital que no se suministra en un soporte material, ese derecho se pierde cuando comienza el suministro, si antes del pago solicitaste expresamente que comenzara de inmediato, reconociste que así pierdes el desistimiento y te enviamos la confirmación en un soporte duradero (artículo 16, letra m), de la Directiva 2011/83/UE y normativa nacional de transposición). En nuestros PDF, el suministro comienza con la primera descarga.",
      `Antes de la primera descarga puedes desistir en un plazo de 14 días desde la celebración del contrato con la función «Desistir del contrato aquí» o escribiendo a ${SELLER_EMAIL}, si lo deseas con el formulario de abajo. Reembolsamos el importe íntegro, con el mismo medio de pago, en un plazo de 14 días desde tu comunicación. Lo mismo se aplica si la descarga comenzó antes de que se te enviara la confirmación.`,
    ],
    guaranteeTitle: "Archivo defectuoso o no conforme",
    guarantee: `Cuentas con la garantía legal de conformidad: si el archivo es defectuoso, no se abre, está incompleto o no corresponde a su descripción, tienes derecho a que se ponga en conformidad o, en los casos previstos por la ley, a una reducción del precio o a la resolución del contrato (Directiva (UE) 2019/770 y normativa nacional de transposición). La pérdida del desistimiento y las limitaciones de responsabilidad de estos términos no excluyen ni limitan estos derechos. Escribe a ${SELLER_EMAIL}.`,
    formTitle: "Modelo de formulario de desistimiento",
    form: `A la atención de: ${SELLER_NAME}, ${SELLER_EMAIL}\nPor la presente comunico que desisto de mi contrato de suministro del siguiente contenido digital: ____\nPedido el: ____   Referencia: ____\nNombre del consumidor: ____\nDirección del consumidor: ____\nFecha: ____   Firma (solo si el formulario se presenta en papel): ____`,
  },
};

export function digitalContentTerms(lang: Locale, seller: SellerDetails = {}) {
  const c = COPY[lang];
  const sellerLine = [
    `${c.seller}: ${SELLER_NAME}`,
    seller.address && `${c.address}: ${seller.address}`,
    seller.vatId && `${c.vat}: ${seller.vatId}`,
    SELLER_EMAIL,
  ].filter(Boolean).join(" — ");
  return { ...c, sellerLine };
}
