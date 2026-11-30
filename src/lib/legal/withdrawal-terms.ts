// src/lib/legal/withdrawal-terms.ts
// Informazione sul recesso e sull'esistenza e collocazione della funzione online, per tutti i prodotti
// (art. 49, c. 1, lett. h, e art. 54-bis Codice del consumo). Testo da far verificare a un professionista.

import type { Locale } from "@/lib/paths";
import { CONFIRM_LABEL, SELLER_EMAIL, WITHDRAW_LABEL } from "@/lib/withdrawal";

export function withdrawalTerms(lang: Locale): { title: string; paragraphs: string[] } {
  const open = WITHDRAW_LABEL[lang];
  const confirm = CONFIRM_LABEL[lang];
  return {
    it: {
      title: "Diritto di recesso: come esercitarlo",
      paragraphs: [
        "Se acquisti come consumatore, per i contratti conclusi online hai in generale 14 giorni dalla conclusione del contratto per recedere senza indicarne il motivo. Per i contenuti digitali (guide e mappe PDF) valgono le condizioni della sezione dedicata.",
        `Puoi recedere con la funzione «${open}», presente in fondo a ogni pagina e nel tuo profilo, anche senza accedere a un account: compili la dichiarazione e la invii con «${confirm}». Ricevi subito a schermo e per email la ricevuta con contenuto, data e ora. Puoi anche scrivere a ${SELLER_EMAIL} o usare il modulo tipo. È sufficiente inviare la dichiarazione prima della scadenza del termine.`,
        "In caso di recesso rimborsiamo quanto dovuto con lo stesso mezzo di pagamento, senza indebito ritardo e comunque entro 14 giorni da quando ne siamo informati. Il recesso non è la disdetta del rinnovo automatico, che ferma soltanto i prossimi addebiti.",
      ],
    },
    en: {
      title: "Right of withdrawal: how to exercise it",
      paragraphs: [
        "If you buy as a consumer, for contracts concluded online you generally have 14 days from the conclusion of the contract to withdraw without giving a reason. Digital content (PDF guides and maps) is subject to the conditions in its own section.",
        `You can withdraw with the “${open}” function, at the bottom of every page and in your profile, even without logging in: fill in the statement and send it with “${confirm}”. You immediately receive, on screen and by email, a receipt with its content, date and time. You may also write to ${SELLER_EMAIL} or use the model form. It is enough to send the statement before the period ends.`,
        "If you withdraw we refund the amount due using the same means of payment, without undue delay and in any event within 14 days of being informed. Withdrawal is not the same as cancelling automatic renewal, which only stops future charges.",
      ],
    },
    fr: {
      title: "Droit de rétractation : comment l'exercer",
      paragraphs: [
        "Si vous achetez en tant que consommateur, pour les contrats conclus en ligne vous disposez en général de 14 jours à compter de la conclusion du contrat pour vous rétracter sans motif. Les contenus numériques (guides et cartes PDF) suivent les conditions de leur section.",
        `Vous pouvez vous rétracter avec la fonction « ${open} », en bas de chaque page et dans votre profil, même sans vous connecter : remplissez la déclaration et envoyez-la avec « ${confirm} ». Vous recevez immédiatement, à l'écran et par e-mail, un accusé de réception avec son contenu, la date et l'heure. Vous pouvez aussi écrire à ${SELLER_EMAIL} ou utiliser le formulaire type. Il suffit d'envoyer la déclaration avant la fin du délai.`,
        "En cas de rétractation, nous remboursons les sommes dues avec le même moyen de paiement, sans retard excessif et au plus tard dans les 14 jours suivant la date à laquelle nous en sommes informés. La rétractation n'est pas la résiliation du renouvellement automatique, qui arrête seulement les prochains prélèvements.",
      ],
    },
    es: {
      title: "Derecho de desistimiento: cómo ejercerlo",
      paragraphs: [
        "Si compras como consumidor, en los contratos celebrados en línea dispones en general de 14 días desde la celebración del contrato para desistir sin indicar el motivo. Los contenidos digitales (guías y mapas en PDF) se rigen por las condiciones de su sección.",
        `Puedes desistir con la función «${open}», al pie de cada página y en tu perfil, incluso sin iniciar sesión: rellena la declaración y envíala con «${confirm}». Recibes de inmediato, en pantalla y por correo, un acuse de recibo con su contenido, fecha y hora. También puedes escribir a ${SELLER_EMAIL} o usar el formulario modelo. Basta con enviar la declaración antes de que termine el plazo.`,
        "Si desistes, reembolsamos lo que corresponda con el mismo medio de pago, sin demora indebida y en todo caso en un plazo de 14 días desde que se nos informe. El desistimiento no es la cancelación de la renovación automática, que solo detiene los próximos cargos.",
      ],
    },
  }[lang];
}
