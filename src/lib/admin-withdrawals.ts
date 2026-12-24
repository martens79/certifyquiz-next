// Tipi ed etichette del pannello "Recessi" (solo amministratori, in italiano).

export type AdminStatus = "received" | "in_review" | "refund_pending" | "refunded" | "closed_no_refund" | "duplicate";

export const ADMIN_STATUS: Record<AdminStatus, string> = {
  received: "Ricevuta",
  in_review: "In lavorazione",
  refund_pending: "Rimborso da eseguire",
  refunded: "Rimborsata",
  closed_no_refund: "Chiusa senza rimborso",
  duplicate: "Duplicata",
};

export const ADMIN_TYPE: Record<string, string> = {
  premium: "Abbonamento Premium",
  package: "Pacchetto",
  guide: "Guida PDF",
  map: "Mappe PDF",
  other: "Altro",
};

export const ADMIN_LEVEL: Record<string, string> = {
  likely_due: "Rimborso probabilmente dovuto",
  to_check: "Da verificare",
  likely_lost: "Recesso probabilmente perso",
  late: "Probabilmente fuori termine",
};

export type AdminItem = {
  id: number;
  reference: string;
  identity: "account" | "unverified";
  userId: number | null;
  name: string;
  email: string;
  lang: string;
  contractType: string;
  contractLabel: string;
  status: AdminStatus;
  version: number;
  submittedAt: string;
  refundDueAt: string;
  daysLeft: number;
  overdue: boolean;
  receiptSentAt: string | null;
  receiptAttempts: number;
  notifiedAt: string | null;
};

export type AdminDetail = AdminItem & {
  statement: string;
  contractRef: string | null;
  snapshot: Record<string, unknown> | null;
  receipt: { subject: string; text: string };
  assessment: { level: string; notes: string[]; actions: string[] };
  currentState: Record<string, unknown> | null;
  accounts: { id: number; email: string; username: string }[] | null;
  related: { id: number; reference: string; status: AdminStatus }[];
  allowedStatuses: AdminStatus[];
  events: { id: number; at: string; actorUserId: number | null; action: string; from: string | null; to: string | null; note: string | null }[];
};

export type AdminCounts = { total: number; open: number; overdue: number; receiptsPending: number };

const OPEN: AdminStatus[] = ["received", "in_review", "refund_pending"];

/** Scadenza del rimborso in parole, con il livello di urgenza. */
export function dueState(item: Pick<AdminItem, "status" | "daysLeft" | "overdue">): { text: string; tone: "late" | "soon" | "ok" | "closed" } {
  if (!OPEN.includes(item.status)) return { text: "chiusa", tone: "closed" };
  if (item.overdue) return { text: "SCADUTO", tone: "late" };
  const text = item.daysLeft <= 1 ? "scade entro 24 ore" : `${item.daysLeft} giorni`;
  return { text, tone: item.daysLeft <= 3 ? "soon" : "ok" };
}

/** Una nota è obbligatoria per chiudere senza rimborso, segnare un doppione o riaprire. */
export const noteRequired = (from: AdminStatus, to: AdminStatus) =>
  to === "closed_no_refund" || to === "duplicate" || !OPEN.includes(from);

export const ADMIN_ERRORS: Record<string, string> = {
  stale_version: "Qualcun altro ha aggiornato la richiesta: ricaricata, riprova.",
  transition_not_allowed: "Passaggio di stato non consentito.",
  note_required: "Scrivi una nota di almeno 10 caratteri.",
  another_request_open: "Esiste un'altra richiesta aperta per lo stesso contratto.",
  invalid_field: "Identificativo del rimborso non valido.",
  receipt_failed: "Invio della ricevuta non riuscito: controlla Brevo.",
  receipt_skipped: "Un invio è appena stato tentato: riprova fra qualche secondo.",
};
