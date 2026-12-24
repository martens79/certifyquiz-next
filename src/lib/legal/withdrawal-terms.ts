// src/lib/legal/withdrawal-terms.ts
// Informazione sul recesso e sull'esistenza e collocazione della funzione online, per tutti i prodotti
// (art. 49, c. 1, lett. h, e art. 54-bis Codice del consumo). Testo da far verificare a un professionista.

import type { Locale } from "@/lib/paths";
import { CONFIRM_LABEL, SELLER_EMAIL, WITHDRAW_LABEL } from "@/lib/withdrawal";
import { SELLER_NAME, type SellerDetails } from "@/lib/legal/digital-content-terms";

// Modulo tipo di recesso (allegato I, parte B) per abbonamenti, pacchetti e ogni altro contratto.
const FORM: Record<Locale, { title: string; body: (seller: string) => string }> = {
  it: {
    title: "Modulo tipo di recesso (facoltativo)",
    body: (s) => `Destinatario: ${s}
Con la presente notifico il recesso dal mio contratto relativo al seguente servizio o contenuto digitale: ____
Concluso il: ____   Riferimento: ____
Nome del consumatore: ____
Indirizzo del consumatore: ____
Data: ____   Firma (solo se il modulo è inviato su carta): ____`,
  },
  en: {
    title: "Model withdrawal form (optional)",
    body: (s) => `To: ${s}
I hereby give notice that I withdraw from my contract for the following service or digital content: ____
Concluded on: ____   Reference: ____
Name of consumer: ____
Address of consumer: ____
Date: ____   Signature (only if this form is notified on paper): ____`,
  },
  fr: {
    title: "Modèle de formulaire de rétractation (facultatif)",
    body: (s) => `À l'attention de : ${s}
Je vous notifie par la présente ma rétractation du contrat portant sur le service ou le contenu numérique suivant : ____
Conclu le : ____   Référence : ____
Nom du consommateur : ____
Adresse du consommateur : ____
Date : ____   Signature (uniquement en cas de notification sur papier) : ____`,
  },
  es: {
    title: "Modelo de formulario de desistimiento (opcional)",
    body: (s) => `A la atención de: ${s}
Por la presente comunico que desisto de mi contrato relativo al siguiente servicio o contenido digital: ____
Celebrado el: ____   Referencia: ____
Nombre del consumidor: ____
Dirección del consumidor: ____
Fecha: ____   Firma (solo si el formulario se presenta en papel): ____`,
  },
};

export function withdrawalTerms(
  lang: Locale,
  seller: SellerDetails = {}
): { title: string; paragraphs: string[]; formTitle: string; form: string } {
  const open = WITHDRAW_LABEL[lang];
  const confirm = CONFIRM_LABEL[lang];
  const recipient = [SELLER_NAME, seller.address, SELLER_EMAIL].filter(Boolean).join(", ");
  const text = {
    it: {
      title: "Diritto di recesso: come esercitarlo",
      paragraphs: [
        "Se acquisti come consumatore, per i contratti conclusi online hai in generale 14 giorni dalla conclusione del contratto per recedere senza indicarne il motivo. Per abbonamenti Premium e pacchetti puoi recedere anche se hai già iniziato a usare il servizio. Per i contenuti digitali (guide e mappe PDF) valgono le condizioni della sezione dedicata.",
        `Puoi recedere con la funzione «${open}», presente in fondo a ogni pagina e nel tuo profilo, anche senza accedere a un account: compili la dichiarazione e la invii con «${confirm}». Ricevi subito a schermo e per email la ricevuta con contenuto, data e ora. Puoi anche scrivere a ${SELLER_EMAIL} o usare il modulo tipo. È sufficiente inviare la dichiarazione prima della scadenza del termine.`,
        "In caso di recesso rimborsiamo quanto dovuto con lo stesso mezzo di pagamento, senza indebito ritardo e comunque entro 14 giorni da quando ne siamo informati. Il recesso non è la disdetta del rinnovo automatico, che ferma soltanto i prossimi addebiti.",
      ],
    },
    en: {
      title: "Right of withdrawal: how to exercise it",
      paragraphs: [
        "If you buy as a consumer, for contracts concluded online you generally have 14 days from the conclusion of the contract to withdraw without giving a reason. For Premium subscriptions and packages you can withdraw even if you have already started using the service. Digital content (PDF guides and maps) is subject to the conditions in its own section.",
        `You can withdraw with the “${open}” function, at the bottom of every page and in your profile, even without logging in: fill in the statement and send it with “${confirm}”. You immediately receive, on screen and by email, a receipt with its content, date and time. You may also write to ${SELLER_EMAIL} or use the model form. It is enough to send the statement before the period ends.`,
        "If you withdraw we refund the amount due using the same means of payment, without undue delay and in any event within 14 days of being informed. Withdrawal is not the same as cancelling automatic renewal, which only stops future charges.",
      ],
    },
    fr: {
      title: "Droit de rétractation : comment l'exercer",
      paragraphs: [
        "Si vous achetez en tant que consommateur, pour les contrats conclus en ligne vous disposez en général de 14 jours à compter de la conclusion du contrat pour vous rétracter sans motif. Pour les abonnements Premium et les packs, vous pouvez vous rétracter même si vous avez déjà commencé à utiliser le service. Les contenus numériques (guides et cartes PDF) suivent les conditions de leur section.",
        `Vous pouvez vous rétracter avec la fonction « ${open} », en bas de chaque page et dans votre profil, même sans vous connecter : remplissez la déclaration et envoyez-la avec « ${confirm} ». Vous recevez immédiatement, à l'écran et par e-mail, un accusé de réception avec son contenu, la date et l'heure. Vous pouvez aussi écrire à ${SELLER_EMAIL} ou utiliser le formulaire type. Il suffit d'envoyer la déclaration avant la fin du délai.`,
        "En cas de rétractation, nous remboursons les sommes dues avec le même moyen de paiement, sans retard excessif et au plus tard dans les 14 jours suivant la date à laquelle nous en sommes informés. La rétractation n'est pas la résiliation du renouvellement automatique, qui arrête seulement les prochains prélèvements.",
      ],
    },
    es: {
      title: "Derecho de desistimiento: cómo ejercerlo",
      paragraphs: [
        "Si compras como consumidor, en los contratos celebrados en línea dispones en general de 14 días desde la celebración del contrato para desistir sin indicar el motivo. En las suscripciones Premium y los paquetes puedes desistir aunque ya hayas empezado a usar el servicio. Los contenidos digitales (guías y mapas en PDF) se rigen por las condiciones de su sección.",
        `Puedes desistir con la función «${open}», al pie de cada página y en tu perfil, incluso sin iniciar sesión: rellena la declaración y envíala con «${confirm}». Recibes de inmediato, en pantalla y por correo, un acuse de recibo con su contenido, fecha y hora. También puedes escribir a ${SELLER_EMAIL} o usar el formulario modelo. Basta con enviar la declaración antes de que termine el plazo.`,
        "Si desistes, reembolsamos lo que corresponda con el mismo medio de pago, sin demora indebida y en todo caso en un plazo de 14 días desde que se nos informe. El desistimiento no es la cancelación de la renovación automática, que solo detiene los próximos cargos.",
      ],
    },
  }[lang];
  return { ...text, formTitle: FORM[lang].title, form: FORM[lang].body(recipient) };
}
