// src/lib/map-purchase.ts
// Logica dell'acquisto singolo di una raccolta mappe, senza React: lettura del ritorno da Stripe, esito della
// richiesta di checkout e attesa della conferma. Nessuno di questi passaggi concede accessi: lo stato lo decide
// il backend (webhook Stripe o verifica server della sessione).

import { isWithdrawalConsentError } from "./withdrawal-consent";

export type PurchaseReturn = { kind: "success"; orderId: string } | { kind: "cancel" } | null;

const ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RETURN_PARAMS = ["purchase", "order"] as const;

/** Parametri aggiunti da Stripe/backend all'URL di ritorno sulla pagina mappe. */
export function readPurchaseReturn(search: string): PurchaseReturn {
  const params = new URLSearchParams(search);
  const purchase = params.get("purchase");
  if (purchase === "cancel") return { kind: "cancel" };
  const orderId = params.get("order") ?? "";
  return purchase === "success" && ORDER_ID.test(orderId) ? { kind: "success", orderId } : null;
}

/** Stesso URL senza i parametri di ritorno (gli altri restano). */
export function withoutPurchaseParams(href: string): string {
  const url = new URL(href);
  RETURN_PARAMS.forEach((name) => url.searchParams.delete(name));
  return `${url.pathname}${url.search}${url.hash}`;
}

export type CheckoutOutcome =
  | { type: "redirect"; url: string }
  | { type: "owned" }
  | { type: "pending" }
  | { type: "login" }
  | { type: "consent" }
  | { type: "price_changed" }
  | { type: "error" };

/** Traduce la risposta di POST /maps/:slug/checkout. Si accetta solo la pagina di pagamento ospitata da Stripe. */
export function checkoutOutcome(status: number, body: unknown): CheckoutOutcome {
  const data = (body ?? {}) as { url?: unknown; error?: unknown };
  if (status === 401) return { type: "login" };
  if (data.error === "already_has_access") return { type: "owned" };
  if (isWithdrawalConsentError(data.error)) return { type: "consent" };
  if (data.error === "price_changed") return { type: "price_changed" };
  if (data.error === "checkout_in_progress" || data.error === "payment_pending") return { type: "pending" };
  if (status !== 200 || typeof data.url !== "string") return { type: "error" };
  try {
    const url = new URL(data.url);
    if (url.protocol === "https:" && url.hostname === "checkout.stripe.com") return { type: "redirect", url: url.href };
  } catch {
    // URL non valido: errore generico.
  }
  return { type: "error" };
}

export type ConfirmationResult = "paid" | "closed" | "pending" | "unauthorized" | "not_found";

/** Attese tra un tentativo e l'altro: circa 45 secondi in tutto. */
export const CONFIRM_DELAYS_MS = [0, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 12000];

const CLOSED = new Set(["refunded", "disputed", "failed", "expired", "cancelled"]);

type WaitOptions = {
  delays?: number[];
  sleep?: (ms: number) => Promise<void>;
  cancelled?: () => boolean;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Chiede al backend lo stato dell'ordine finche' non e' definitivo. Errori di rete e 5xx si riprovano:
 * il pagamento resta comunque affidato al webhook.
 */
export async function waitForPurchase(
  request: () => Promise<{ status: number; body: unknown }>,
  { delays = CONFIRM_DELAYS_MS, sleep = defaultSleep, cancelled = () => false }: WaitOptions = {}
): Promise<ConfirmationResult> {
  for (const delay of delays) {
    if (delay) await sleep(delay);
    if (cancelled()) return "pending";
    try {
      const { status, body } = await request();
      if (status === 401) return "unauthorized";
      if (status === 404) return "not_found";
      const data = (body ?? {}) as { status?: unknown; accessible?: unknown };
      if (status === 200 && data.accessible === true) return "paid";
      if (status === 200 && typeof data.status === "string" && CLOSED.has(data.status)) return "closed";
    } catch {
      // si riprova
    }
  }
  return "pending";
}
