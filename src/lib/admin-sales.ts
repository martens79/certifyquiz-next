// Pannello Admin "Abbonamenti e vendite": tipi, formattazione e chiamate (solo lettura).
// I dati arrivano da /api/admin/analytics/sales/* (backend): importi in centesimi, sempre separati per valuta.

export const SALES_API = "/api/backend/admin/analytics/sales";

export type BusinessSales = {
  sourceReady:boolean; mode:string; status:string; page:number; pageSize:number; total:number;
  totals:{currency:string;payments:number;gross:number;refunds:number;net:number;partialRefunds:number;disputes:number}[];
  rows:{id:number;organizationName:string;organizationType:string;organizationId:string;orderId:string;sourceType:string;
    currency:string;quantity:number;paidMinor:number;refundedMinor:number;netMinor:number;partialRefund:boolean;disputed:boolean;
    disputeState:string|null;livemode:number|null;orderStatus:string;subscriptionStatus:string|null;cancelAtPeriodEnd:boolean;
    licenceStatus:string|null;purchasedCapacity:number|null;assignments:number;reservations:number;unassignedCapacity:number|null;availableCapacity:number;
    paidPeriodEnd:string|null;accessEnd:string|null;inGrace:boolean;paidAt:string|null;stripeReference:string;paymentIntentId:string|null}[];
};

export type Money = { gross: number; refunds: number; net: number; purchases: number; refundsCount: number };
export type CurrencyMoney = Money & { recurring: Money; oneOff: Money; byCategory: Record<string, Money> };
export type WindowKey = "today" | "yesterday" | "d7" | "d30" | "d90" | "month" | "all";

export type SalesSummary = {
  generatedAt: string;
  timezone: string;
  money: Record<WindowKey, Record<string, CurrencyMoney>>;
  packages: Record<WindowKey, { dolphin: number; octopus: number; other: number; refundedOrDisputed: number }>;
  single: Record<WindowKey, { guides: number; maps: number }>;
  nonCommercialAccess: {
    packageEntitlements: Record<string, number>;
    premiumWithoutSubscription: { organization: number; manualOrLegacy: number } | null;
  };
  fees: { available: boolean; reason: string };
  coverage: {
    firstLiveReceiptUtc: string | null; liveReceipts: number;
    packageOrdersWithoutReceipt: number; guidePurchasesWithoutReceipt: number; mapsTable: boolean;
  };
};

export type AmountByCurrency = { currency: string; amount_minor: number }[];

export type SubscriptionRow = {
  id: string; email: string | null; status: string; plan: string | null;
  interval: string | null; intervalCount: number | null; quantity: number;
  currency: string | null; periodAmountMinor: number; mrrMinor: number; discount: string | null;
  cancelAtPeriodEnd: boolean; canceledAt: string | null; currentPeriodEnd: string | null;
  trialEnd: string | null; createdAt: string | null; dbUserId: number | null; anomalies: string[];
};

export type SubscriptionsResponse = {
  keyMode: "live" | "test"; truncated: boolean; generatedAt: string;
  counts: Record<string, number>;
  mrr: AmountByCurrency; trialMrr: AmountByCurrency; atRiskMrr: AmountByCurrency;
  notes: string[]; subscriptions: SubscriptionRow[];
};

export type PackageRow = {
  orderId: string; email: string | null; createdAt: string | null; paidAt: string | null; refundedAt: string | null;
  product: string; productName: string; orderType: string; certSlug: string; certName: string; lang: string | null;
  currency: string; amountMinor: number; paymentStatus: string; accessStatus: string; accessSource: string | null;
  accessExpiresAt: string | null; refundedMinor: number; disputes: number;
  stripePaymentIntentId: string | null; stripeCheckoutSessionId: string | null;
  verifiedReceipt: boolean; testPayment: boolean; anomalies: string[];
};

export type SingleRow = {
  kind: "guide" | "map"; purchaseId: string; email: string | null; purchasedAt: string | null;
  certSlug: string | null; certName: string | null; item: string | null; lang: string | null;
  amountMinor: number; currency: string; paymentStatus: string; refundedMinor: number;
  stripePaymentIntentId: string | null; verifiedReceipt: boolean; anomalies: string[];
};

export type TransactionRow = {
  id: string; type: "payment" | "refund"; occurredAt: string | null; email: string | null;
  category: string; recurring: boolean; purchaseType: string | null; trialConverted: boolean;
  certSlug: string | null; certName: string | null; amountMinor: number; signedAmountMinor: number;
  currency: string; test: boolean; orderId: string | null; stripeReference: string; originalReference: string | null;
};

export type Page<T> = { page: number; pageSize: number; total: number; rows: T[]; truncated?: boolean };

export type ChartsResponse = {
  range: { from: string; to: string; days: number; previous: { from: string; to: string } };
  daily: {
    day: string; previousDay: string;
    current: DayBucket; previous: DayBucket;
  }[];
  byCategory: { current: Record<string, CategoryTotal>; previous: Record<string, CategoryTotal> };
  topCertifications: { current: ({ slug: string } & CategoryTotal)[]; previous: ({ slug: string } & CategoryTotal)[] };
  notes: string[];
};
export type DayBucket = {
  gross: Record<string, number>; refunds: Record<string, number>; net: Record<string, number>;
  byCategory: Record<string, Record<string, number>>;
  newSubscriptions: number; renewals: number; trialConversions: number; purchases: number;
};
export type CategoryTotal = { count: number; amount: Record<string, number> };

export const WINDOW_LABELS: Record<WindowKey, string> = {
  today: "Oggi", yesterday: "Ieri", d7: "Ultimi 7 giorni", d30: "Ultimi 30 giorni",
  d90: "Ultimi 90 giorni", month: "Mese corrente", all: "Totale",
};

export const CATEGORY_LABELS: Record<string, string> = {
  premium: "Premium (abbonamenti)", dolphin: "Dolphin Study", octopus: "Octopus Complete",
  package_other: "Altri pacchetti", guide: "Guide PDF", map: "Mappe PDF", other: "Non classificato",
};

export const ANOMALY_LABELS: Record<string, string> = {
  PAID_WITHOUT_ACCESS: "Pagato senza accesso attivo",
  REFUNDED_WITH_ACCESS: "Rimborsato/contestato con accesso attivo",
  FULL_REFUND_ORDER_STILL_PAID: "Rimborso totale ma ordine ancora pagato",
  PARTIAL_REFUND: "Rimborso parziale",
  DISPUTE: "Contestazione",
  NO_VERIFIED_RECEIPT: "Nessuna ricevuta verificata (storico o webhook perso)",
  TEST_PAYMENT: "Pagamento di prova",
  SOLD_WITHOUT_PAID_AT: "Venduto senza data di pagamento",
  REFUNDED_GUIDE_STILL_ACCESSIBLE: "Guida rimborsata ancora accessibile",
  SUB_NOT_LINKED_TO_USER: "Abbonamento non collegato a un utente",
  SUB_ACTIVE_PREMIUM_OFF: "Abbonamento attivo ma Premium spento",
  PREMIUM_ON_SUB_NOT_ACTIVE: "Premium attivo ma abbonamento non attivo",
  PRICING_NOT_NORMALIZABLE: "Prezzo non normalizzabile per l'MRR",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Pagato", refunded: "Rimborsato", disputed: "Contestato", failed: "Fallito", expired: "Scaduto",
  cancelled: "Annullato", pending: "In attesa", checkout_created: "Checkout aperto",
};
export const ACCESS_LABELS: Record<string, string> = {
  active: "Attivo", expired: "Scaduto", revoked: "Revocato", upgraded: "Sostituito da upgrade", none: "Nessun accesso",
};
export const SUB_STATUS_LABELS: Record<string, string> = {
  active: "Attivo", trialing: "In prova", past_due: "Pagamento in ritardo", unpaid: "Non pagato",
  canceled: "Cancellato", incomplete: "Incompleto", incomplete_expired: "Incompleto scaduto", paused: "In pausa",
};
const INTERVAL_LABELS: Record<string, [string, string]> = {
  day: ["giorno", "giorni"], week: ["settimana", "settimane"], month: ["mese", "mesi"], year: ["anno", "anni"],
};

export function formatMoney(minor: number | null | undefined, currency = "EUR"): string {
  if (minor === null || minor === undefined || !Number.isFinite(minor)) return "—";
  try {
    return new Intl.NumberFormat("it-IT", { style: "currency", currency }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
}

/** Importi multi-valuta come testo, mai sommati tra valute. */
export function formatMoneyList(list: AmountByCurrency | Record<string, number> | undefined): string {
  const entries = Array.isArray(list) ? list.map((x) => [x.currency, x.amount_minor] as const) : Object.entries(list || {});
  if (!entries.length) return formatMoney(0);
  return entries.map(([c, v]) => formatMoney(v, c)).join(" · ");
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatInterval(interval: string | null, count: number | null): string {
  if (!interval) return "—";
  const [one, many] = INTERVAL_LABELS[interval] || [interval, interval];
  const n = count && count > 1 ? count : 1;
  if (interval === "month" && n === 3) return "trimestre";
  return n === 1 ? one : `${n} ${many}`;
}

/** Valute presenti in una finestra, EUR per prima. */
export function currenciesOf(byCurrency: Record<string, unknown> | undefined): string[] {
  const list = Object.keys(byCurrency || {});
  return list.sort((a, b) => (a === "EUR" ? -1 : b === "EUR" ? 1 : a.localeCompare(b)));
}

export function buildQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === "" || v === false || v === "all") continue;
    sp.set(k, String(v === true ? "1" : v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function stripePaymentUrl(paymentIntentId: string | null | undefined): string | null {
  return paymentIntentId && /^pi_[A-Za-z0-9]+$/.test(paymentIntentId) ? `https://dashboard.stripe.com/payments/${paymentIntentId}` : null;
}
export function stripeSubscriptionUrl(id: string | null | undefined): string | null {
  return id && /^sub_[A-Za-z0-9]+$/.test(id) ? `https://dashboard.stripe.com/subscriptions/${id}` : null;
}

export async function salesFetch<T>(path: string, token: string, init: { signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(`${SALES_API}${path}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: init.signal,
  });
  let body: any = null;
  try { body = await res.json(); } catch { /* risposta non JSON */ }
  if (!res.ok) throw new Error(body?.error ? `${body.error} (HTTP ${res.status})` : `HTTP ${res.status}`);
  return body as T;
}

/** Scarica un CSV composto dal backend (stessi filtri della tabella). Ritorna true se il backend ha troncato l'export. */
export async function salesCsv(path: string, token: string, filename: string, download: (name: string, csv: string) => void): Promise<boolean> {
  const res = await fetch(`${SALES_API}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`Export non riuscito (HTTP ${res.status})`);
  download(filename, await res.text());
  return res.headers.get("x-csv-truncated") === "1";
}

/** CSV lato client (abbonamenti, gia' caricati da Stripe): quoting RFC 4180 e formule neutralizzate per Excel/Sheets. */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(columns: { label: string; value: (row: any) => unknown }[], rows: unknown[]): string {
  const lines = [columns.map((c) => csvCell(c.label)).join(",")];
  for (const r of rows) lines.push(columns.map((c) => csvCell(c.value(r))).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}
export const minorToDecimal = (minor: number | null | undefined) => (minor === null || minor === undefined ? "" : (minor / 100).toFixed(2));
