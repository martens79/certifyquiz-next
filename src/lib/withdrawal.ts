// src/lib/withdrawal.ts
// Funzione di recesso online (art. 54-bis Codice del consumo / art. 11-bis direttiva 2011/83/UE).
// Etichette ufficiali dei due pulsanti; percorsi uguali a quelli del backend (services/withdrawalPaths.js).

import type { Locale } from "@/lib/paths";

export const WITHDRAW_PATH: Record<Locale, string> = {
  it: "/it/recesso",
  en: "/withdraw",
  fr: "/fr/retractation",
  es: "/es/desistimiento",
};

export const WITHDRAW_LABEL: Record<Locale, string> = {
  it: "Recedere dal contratto qui",
  en: "Withdraw from contract here",
  fr: "Renoncer au contrat ici",
  es: "Desistir del contrato aquí",
};

export const CONFIRM_LABEL: Record<Locale, string> = {
  it: "Conferma recesso",
  en: "Confirm withdrawal",
  fr: "Confirmer la rétractation",
  es: "Confirmar desistimiento",
};

export const SELLER_EMAIL = "certifyquiz@gmail.com";

export type ContractType = "premium" | "package" | "guide" | "map" | "other";
export const CONTRACT_TYPES: ContractType[] = ["premium", "package", "guide", "map", "other"];

export type Contract = { ref: string; type: ContractType; label: string; purchasedAt: string | null; refunded: boolean };

export type Declaration = {
  lang: Locale;
  name: string;
  email: string;
  details: string;
  website: string;
  contract_ref?: string;
  contract_type?: ContractType;
};

export type Receipt = {
  reference: string;
  submitted_at: string;
  refund_due_at: string;
  statement: string;
  contract_label: string;
  confirmation_email: string;
  receipt: { subject: string; text: string };
  duplicate?: boolean;
  status?: string;
};

export const OTHER_CONTRACT = "other";

type FormValues = { choice: string; type: ContractType | ""; name: string; email: string; details: string; website: string };

/** Corpo della richiesta: o un contratto scelto dall'elenco, oppure la descrizione scritta dal cliente. */
export function declarationFrom(lang: Locale, values: FormValues, hasContracts: boolean): Declaration {
  const base = { lang, name: values.name.trim(), email: values.email.trim(), details: values.details.trim(), website: values.website };
  return hasContracts && values.choice && values.choice !== OTHER_CONTRACT
    ? { ...base, contract_ref: values.choice }
    : { ...base, contract_type: (values.type || undefined) as ContractType | undefined };
}

export type FieldName = "choice" | "type" | "name" | "email" | "details";

/** Controlli prima di chiamare il server (il server li ripete). Non valutano se il recesso spetta. */
export function missingFields(values: FormValues, hasContracts: boolean): FieldName[] {
  const missing: FieldName[] = [];
  const described = !hasContracts || values.choice === OTHER_CONTRACT;
  if (hasContracts && !values.choice) missing.push("choice");
  if (described && !values.type) missing.push("type");
  if (values.name.trim().length < 2) missing.push("name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) missing.push("email");
  if (described && values.details.trim().length < 10) missing.push("details");
  return missing;
}

export type WithdrawalErrorKind = "fields" | "links" | "changed" | "limit" | "session" | "contract" | "unavailable";

/** Traduce la risposta del server in un messaggio per il cliente. */
export function errorKind(status: number, body: unknown): { kind: WithdrawalErrorKind; field?: FieldName } {
  const data = (body ?? {}) as { error?: unknown; field?: unknown };
  if (status === 401) return { kind: "session" };
  if (status === 429) return { kind: "limit" };
  if (data.error === "statement_changed" || data.error === "idempotency_conflict") return { kind: "changed" };
  if (data.error === "contract_not_found") return { kind: "contract" };
  if (data.error === "links_not_allowed") return { kind: "links", field: data.field as FieldName };
  if (status === 400) {
    const field = data.field === "contract_type" ? "type" : data.field === "contract_ref" ? "choice" : (data.field as FieldName);
    return { kind: "fields", field };
  }
  return { kind: "unavailable" };
}

export function isReceipt(body: unknown): body is Receipt {
  const r = body as Receipt | null;
  return !!r && typeof r.reference === "string" && typeof r.submitted_at === "string" && typeof r.receipt?.text === "string";
}

/** Via alternativa sempre disponibile: la stessa dichiarazione per email. */
export function mailtoHref(lang: Locale, statement: string): string {
  const subject = { it: "Recesso dal contratto", en: "Withdrawal from contract", fr: "Rétractation du contrat", es: "Desistimiento del contrato" }[lang];
  return `mailto:${SELLER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(statement)}`;
}

export const formatDateTime = (lang: Locale, iso: string) =>
  `${new Intl.DateTimeFormat({ it: "it-IT", en: "en-GB", fr: "fr-FR", es: "es-ES" }[lang], {
    dateStyle: "long",
    timeStyle: "medium",
    timeZone: "Europe/Rome",
  }).format(new Date(iso))} (Europe/Rome)`;

type Copy = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  intro: string;
  notCancel: string;
  manageRenewal: string;
  when: string;
  digital: string;
  step1: string;
  step2: string;
  guestHint: string;
  login: string;
  choose: string;
  groups: { premium: string; package: string; digital: string };
  refunded: string;
  other: string;
  typeLabel: string;
  typePlaceholder: string;
  types: Record<ContractType, string>;
  detailsLabel: string;
  detailsHint: string;
  notesLabel: string;
  name: string;
  email: string;
  next: string;
  back: string;
  review: (confirm: string) => string;
  sending: string;
  loading: string;
  done: string;
  doneText: (reference: string, when: string) => string;
  emailNote: (email: string) => string;
  duplicate: string;
  download: string;
  print: string;
  another: string;
  mine: string;
  statuses: Record<string, string>;
  fallback: string;
  fallbackCta: string;
  required: Record<FieldName, string>;
  errors: Record<WithdrawalErrorKind, string>;
};

export const WITHDRAW_COPY: Record<Locale, Copy> = {
  it: {
    metaTitle: "Recedere dal contratto | CertifyQuiz",
    metaDescription: "Esercita online il diritto di recesso su abbonamenti Premium, pacchetti, guide e mappe PDF di CertifyQuiz.",
    title: "Recesso dal contratto",
    intro: "Da qui puoi recedere da un contratto concluso online con CertifyQuiz: abbonamento Premium, pacchetto Dolphin o Octopus, guida o mappe PDF. Non devi indicare un motivo e non serve un account.",
    notCancel: "Il recesso non è la disdetta del rinnovo. La disdetta ferma i prossimi addebiti; con il recesso sciogli il contratto e, se ti spetta, ottieni il rimborso.",
    manageRenewal: "Vuoi solo fermare il rinnovo? Vai al profilo",
    when: "Di regola hai 14 giorni dalla conclusione del contratto. Se ritieni di averne diritto oltre quel termine, puoi comunque inviare la dichiarazione.",
    digital: "Per guide e mappe PDF il diritto può non esserci più se hai scaricato il file dopo aver dato il consenso e ricevuto la conferma.",
    step1: "1. La tua dichiarazione",
    step2: "2. Controlla e conferma",
    guestHint: "Hai un account? Accedendo scegli il contratto dall'elenco. Non è obbligatorio.",
    login: "Accedi",
    choose: "Da quale contratto vuoi recedere?",
    groups: { premium: "Abbonamento Premium", package: "Pacchetti", digital: "Guide e mappe PDF" },
    refunded: "già rimborsato o contestato",
    other: "Un altro contratto, oppure non lo trovo nell'elenco",
    typeLabel: "Tipo di contratto",
    typePlaceholder: "Scegli…",
    types: { premium: "Abbonamento Premium", package: "Pacchetto di certificazione", guide: "Guida PDF", map: "Mappe concettuali PDF", other: "Altro" },
    detailsLabel: "Dati per identificare il contratto",
    detailsHint: "Per esempio data dell'acquisto, prodotto, importo, email usata o riferimento dell'ordine.",
    notesLabel: "Note (facoltative)",
    name: "Nome e cognome",
    email: "Email a cui inviare la ricevuta",
    next: "Continua",
    back: "Modifica",
    review: (confirm) => `Questa è la dichiarazione che stai per inviare. Con «${confirm}» eserciti il recesso.`,
    sending: "Invio in corso…",
    loading: "Caricamento dei tuoi contratti…",
    done: "Recesso inviato",
    doneText: (reference, when) => `Riferimento ${reference}, ricevuto il ${when}.`,
    emailNote: (email) => `Inviamo la ricevuta a ${email}. Conservane una copia anche da qui.`,
    duplicate: "Il recesso era già stato registrato: questa è la ricevuta del primo invio, che resta valida.",
    download: "Scarica la ricevuta",
    print: "Stampa",
    another: "Invia un altro recesso",
    mine: "Le tue richieste di recesso",
    statuses: { received: "Ricevuta", in_review: "In lavorazione", refund_pending: "Rimborso in preparazione", refunded: "Rimborsata", closed_no_refund: "Chiusa senza rimborso", duplicate: "Duplicata" },
    fallback: `Puoi sempre recedere scrivendo a ${SELLER_EMAIL}.`,
    fallbackCta: "Invia per email",
    required: { choice: "Scegli un contratto.", type: "Scegli il tipo di contratto.", name: "Scrivi nome e cognome.", email: "Scrivi un indirizzo email valido.", details: "Aggiungi i dati per identificare il contratto (almeno 10 caratteri)." },
    errors: {
      fields: "Controlla il campo evidenziato.",
      links: "Senza accesso non si possono inserire collegamenti a siti: toglili e riprova.",
      changed: "I dati sono cambiati: ricontrolla la dichiarazione e conferma di nuovo.",
      limit: "Troppi invii ravvicinati. Il recesso resta possibile per email.",
      session: "La sessione è scaduta. Accedi di nuovo oppure compila il modulo senza accesso.",
      contract: "Contratto non trovato: scegli «un altro contratto» e descrivilo.",
      unavailable: "Non siamo riusciti a registrare la richiesta. Riprova oppure inviala per email.",
    },
  },
  en: {
    metaTitle: "Withdraw from contract | CertifyQuiz",
    metaDescription: "Exercise your right of withdrawal online for CertifyQuiz Premium subscriptions, packages, PDF guides and concept maps.",
    title: "Withdraw from a contract",
    intro: "Here you can withdraw from a contract concluded online with CertifyQuiz: Premium subscription, Dolphin or Octopus package, PDF guide or concept maps. You do not have to give a reason and you do not need an account.",
    notCancel: "Withdrawal is not the same as cancelling renewal. Cancelling stops future charges; withdrawing ends the contract and, where you are entitled to it, gets you a refund.",
    manageRenewal: "Only want to stop renewal? Go to your profile",
    when: "As a rule you have 14 days from the conclusion of the contract. If you believe you are entitled beyond that period, you can still send the statement.",
    digital: "For PDF guides and maps the right may no longer apply if you downloaded the file after giving your consent and receiving the confirmation.",
    step1: "1. Your statement",
    step2: "2. Check and confirm",
    guestHint: "Have an account? Log in to pick the contract from a list. It is not required.",
    login: "Log in",
    choose: "Which contract do you want to withdraw from?",
    groups: { premium: "Premium subscription", package: "Packages", digital: "PDF guides and maps" },
    refunded: "already refunded or disputed",
    other: "Another contract, or I cannot find it in the list",
    typeLabel: "Type of contract",
    typePlaceholder: "Choose…",
    types: { premium: "Premium subscription", package: "Certification package", guide: "PDF guide", map: "PDF concept maps", other: "Other" },
    detailsLabel: "Details identifying the contract",
    detailsHint: "For example purchase date, product, amount, email used or order reference.",
    notesLabel: "Notes (optional)",
    name: "Full name",
    email: "Email address for the receipt",
    next: "Continue",
    back: "Edit",
    review: (confirm) => `This is the statement you are about to send. By pressing “${confirm}” you exercise your withdrawal.`,
    sending: "Sending…",
    loading: "Loading your contracts…",
    done: "Withdrawal sent",
    doneText: (reference, when) => `Reference ${reference}, received on ${when}.`,
    emailNote: (email) => `We are sending the receipt to ${email}. Keep a copy from this page too.`,
    duplicate: "Your withdrawal was already recorded: this is the receipt of the first submission, which remains valid.",
    download: "Download the receipt",
    print: "Print",
    another: "Send another withdrawal",
    mine: "Your withdrawal requests",
    statuses: { received: "Received", in_review: "In progress", refund_pending: "Refund being prepared", refunded: "Refunded", closed_no_refund: "Closed without refund", duplicate: "Duplicate" },
    fallback: `You can always withdraw by writing to ${SELLER_EMAIL}.`,
    fallbackCta: "Send by email",
    required: { choice: "Choose a contract.", type: "Choose the type of contract.", name: "Enter your full name.", email: "Enter a valid email address.", details: "Add details identifying the contract (at least 10 characters)." },
    errors: {
      fields: "Check the highlighted field.",
      links: "Website links are not allowed without logging in: remove them and try again.",
      changed: "The details changed: check the statement again and confirm.",
      limit: "Too many submissions in a short time. You can still withdraw by email.",
      session: "Your session has expired. Log in again or fill in the form without logging in.",
      contract: "Contract not found: choose “another contract” and describe it.",
      unavailable: "We could not record your request. Try again or send it by email.",
    },
  },
  fr: {
    metaTitle: "Renoncer au contrat | CertifyQuiz",
    metaDescription: "Exercez en ligne votre droit de rétractation pour les abonnements Premium, packs, guides et cartes PDF de CertifyQuiz.",
    title: "Rétractation du contrat",
    intro: "Ici vous pouvez vous rétracter d'un contrat conclu en ligne avec CertifyQuiz : abonnement Premium, pack Dolphin ou Octopus, guide ou cartes PDF. Aucun motif n'est demandé et aucun compte n'est nécessaire.",
    notCancel: "La rétractation n'est pas la résiliation du renouvellement. La résiliation arrête les prochains prélèvements ; la rétractation met fin au contrat et, si vous y avez droit, donne lieu au remboursement.",
    manageRenewal: "Vous voulez seulement arrêter le renouvellement ? Allez dans votre profil",
    when: "En règle générale, vous disposez de 14 jours à compter de la conclusion du contrat. Si vous estimez y avoir droit au-delà, vous pouvez tout de même envoyer la déclaration.",
    digital: "Pour les guides et cartes PDF, le droit peut ne plus exister si vous avez téléchargé le fichier après avoir donné votre consentement et reçu la confirmation.",
    step1: "1. Votre déclaration",
    step2: "2. Vérifiez et confirmez",
    guestHint: "Vous avez un compte ? En vous connectant, choisissez le contrat dans la liste. Ce n'est pas obligatoire.",
    login: "Se connecter",
    choose: "De quel contrat souhaitez-vous vous rétracter ?",
    groups: { premium: "Abonnement Premium", package: "Packs", digital: "Guides et cartes PDF" },
    refunded: "déjà remboursé ou contesté",
    other: "Un autre contrat, ou je ne le trouve pas dans la liste",
    typeLabel: "Type de contrat",
    typePlaceholder: "Choisir…",
    types: { premium: "Abonnement Premium", package: "Pack de certification", guide: "Guide PDF", map: "Cartes conceptuelles PDF", other: "Autre" },
    detailsLabel: "Éléments permettant d'identifier le contrat",
    detailsHint: "Par exemple la date d'achat, le produit, le montant, l'e-mail utilisé ou la référence de commande.",
    notesLabel: "Remarques (facultatif)",
    name: "Nom et prénom",
    email: "E-mail pour l'accusé de réception",
    next: "Continuer",
    back: "Modifier",
    review: (confirm) => `Voici la déclaration que vous allez envoyer. En appuyant sur « ${confirm} », vous exercez votre rétractation.`,
    sending: "Envoi en cours…",
    loading: "Chargement de vos contrats…",
    done: "Rétractation envoyée",
    doneText: (reference, when) => `Référence ${reference}, reçue le ${when}.`,
    emailNote: (email) => `Nous envoyons l'accusé de réception à ${email}. Conservez-en aussi une copie depuis cette page.`,
    duplicate: "Votre rétractation était déjà enregistrée : voici l'accusé du premier envoi, qui reste valable.",
    download: "Télécharger l'accusé",
    print: "Imprimer",
    another: "Envoyer une autre rétractation",
    mine: "Vos demandes de rétractation",
    statuses: { received: "Reçue", in_review: "En cours", refund_pending: "Remboursement en préparation", refunded: "Remboursée", closed_no_refund: "Clôturée sans remboursement", duplicate: "Doublon" },
    fallback: `Vous pouvez toujours vous rétracter en écrivant à ${SELLER_EMAIL}.`,
    fallbackCta: "Envoyer par e-mail",
    required: { choice: "Choisissez un contrat.", type: "Choisissez le type de contrat.", name: "Indiquez votre nom et prénom.", email: "Indiquez une adresse e-mail valide.", details: "Ajoutez de quoi identifier le contrat (au moins 10 caractères)." },
    errors: {
      fields: "Vérifiez le champ signalé.",
      links: "Les liens vers des sites ne sont pas autorisés sans connexion : retirez-les et réessayez.",
      changed: "Les données ont changé : vérifiez à nouveau la déclaration et confirmez.",
      limit: "Trop d'envois rapprochés. Vous pouvez toujours vous rétracter par e-mail.",
      session: "Votre session a expiré. Reconnectez-vous ou remplissez le formulaire sans connexion.",
      contract: "Contrat introuvable : choisissez « un autre contrat » et décrivez-le.",
      unavailable: "Nous n'avons pas pu enregistrer votre demande. Réessayez ou envoyez-la par e-mail.",
    },
  },
  es: {
    metaTitle: "Desistir del contrato | CertifyQuiz",
    metaDescription: "Ejerce en línea tu derecho de desistimiento sobre suscripciones Premium, paquetes, guías y mapas PDF de CertifyQuiz.",
    title: "Desistimiento del contrato",
    intro: "Aquí puedes desistir de un contrato celebrado en línea con CertifyQuiz: suscripción Premium, paquete Dolphin u Octopus, guía o mapas en PDF. No tienes que indicar un motivo ni necesitas una cuenta.",
    notCancel: "Desistir no es lo mismo que cancelar la renovación. Cancelar detiene los próximos cargos; desistir pone fin al contrato y, si te corresponde, conlleva el reembolso.",
    manageRenewal: "¿Solo quieres detener la renovación? Ve a tu perfil",
    when: "Por regla general tienes 14 días desde la celebración del contrato. Si consideras que te corresponde fuera de ese plazo, puedes enviar la declaración igualmente.",
    digital: "En las guías y mapas en PDF el derecho puede dejar de existir si descargaste el archivo después de dar tu consentimiento y recibir la confirmación.",
    step1: "1. Tu declaración",
    step2: "2. Revisa y confirma",
    guestHint: "¿Tienes cuenta? Si inicias sesión eliges el contrato de una lista. No es obligatorio.",
    login: "Iniciar sesión",
    choose: "¿De qué contrato quieres desistir?",
    groups: { premium: "Suscripción Premium", package: "Paquetes", digital: "Guías y mapas PDF" },
    refunded: "ya reembolsado o disputado",
    other: "Otro contrato, o no lo encuentro en la lista",
    typeLabel: "Tipo de contrato",
    typePlaceholder: "Elegir…",
    types: { premium: "Suscripción Premium", package: "Paquete de certificación", guide: "Guía PDF", map: "Mapas conceptuales PDF", other: "Otro" },
    detailsLabel: "Datos para identificar el contrato",
    detailsHint: "Por ejemplo la fecha de compra, el producto, el importe, el correo usado o la referencia del pedido.",
    notesLabel: "Notas (opcional)",
    name: "Nombre y apellidos",
    email: "Correo para el acuse de recibo",
    next: "Continuar",
    back: "Modificar",
    review: (confirm) => `Esta es la declaración que vas a enviar. Al pulsar «${confirm}» ejerces el desistimiento.`,
    sending: "Enviando…",
    loading: "Cargando tus contratos…",
    done: "Desistimiento enviado",
    doneText: (reference, when) => `Referencia ${reference}, recibido el ${when}.`,
    emailNote: (email) => `Enviamos el acuse de recibo a ${email}. Guarda también una copia desde esta página.`,
    duplicate: "Tu desistimiento ya estaba registrado: este es el acuse del primer envío, que sigue siendo válido.",
    download: "Descargar el acuse",
    print: "Imprimir",
    another: "Enviar otro desistimiento",
    mine: "Tus solicitudes de desistimiento",
    statuses: { received: "Recibida", in_review: "En trámite", refund_pending: "Reembolso en preparación", refunded: "Reembolsada", closed_no_refund: "Cerrada sin reembolso", duplicate: "Duplicada" },
    fallback: `Siempre puedes desistir escribiendo a ${SELLER_EMAIL}.`,
    fallbackCta: "Enviar por correo",
    required: { choice: "Elige un contrato.", type: "Elige el tipo de contrato.", name: "Escribe tu nombre y apellidos.", email: "Escribe un correo válido.", details: "Añade datos para identificar el contrato (al menos 10 caracteres)." },
    errors: {
      fields: "Revisa el campo señalado.",
      links: "Sin iniciar sesión no se admiten enlaces a sitios web: quítalos y vuelve a intentarlo.",
      changed: "Los datos han cambiado: revisa de nuevo la declaración y confirma.",
      limit: "Demasiados envíos seguidos. Puedes desistir igualmente por correo.",
      session: "Tu sesión ha caducado. Inicia sesión de nuevo o rellena el formulario sin sesión.",
      contract: "Contrato no encontrado: elige «otro contrato» y descríbelo.",
      unavailable: "No hemos podido registrar tu solicitud. Vuelve a intentarlo o envíala por correo.",
    },
  },
};
