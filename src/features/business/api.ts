import { getToken } from "@/lib/auth";
import { authGeneration, assertAuthGeneration } from "@/lib/auth-session";
export class BusinessError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}
export async function businessRequest<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
  signal?: AbortSignal,
): Promise<T> {
  const generation = authGeneration(),
    token = getToken();
  const options = {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store" as RequestCache,
    signal,
  };
  let r = await fetch("/api/business" + path, options);
  if (r.status === 401 && token) {
    try {
      await (await import("@/lib/apiClient")).authMe();
      assertAuthGeneration(generation);
      const fresh = getToken();
      if (fresh && fresh !== token)
        r = await fetch("/api/business" + path, {
          ...options,
          headers: { ...options.headers, authorization: "Bearer " + fresh },
        });
    } catch {
      throw new BusinessError("UNAUTHORIZED", 401);
    }
  }

  const data = await r.json();
  assertAuthGeneration(generation);
  if (!r.ok)
    throw new BusinessError(data.error || "BUSINESS_UNAVAILABLE", r.status);
  return data;
}
export type Quote = {
  planCode: string;
  quantity: number;
  baseUnitAmountMinor: number;
  discountMinor: number;
  amountMinor: number;
  subtotalMinor: number;
  breakdown: {
    from: number;
    to: number | null;
    quantity: number;
    discountBp: number;
    unitAmountMinor: number;
    amountMinor: number;
  }[];
};
export type Organization = {
  organizationId: string;
  name: string;
  type: "business" | "education";
  roles: string[];
  membershipId: number;
  monitoringEnabled: boolean;
};
export type Dashboard = {
  organization: Organization;
  membershipId: number;
  roles: string[];
  canManage: boolean;
  canBill: boolean;
  canMonitor: boolean;
  noticeVersion: string;
  sharing: null | { acceptedAt: string };
  licences: null | {
    purchased: number;
    assigned: number;
    reserved: number;
    available: number;
  };
  pools: {
    status: string;
    quantity: number;
    startsAt: string;
    endsAt: string;
    planCode: string;
  }[];
  orders: {
    orderId: string;
    status: string;
    quantity: number;
    currency: string;
    amountMinor: number;
    createdAt: string;
    planCode: string;
  }[];
  subscriptions: {
    subscriptionId: string;
    status: string;
    planCode: string;
    quantity: number;
    periodEnd: string;
    cancelAtPeriodEnd: boolean;
  }[];
  assignments: { assignmentId: number; membershipId: number }[];
  payments: {
    sourceType: string;
    paidMinor: number;
    refundedMinor: number;
    updatedAt: string;
  }[];
};
export type Invitation = {
  invitationId: string;
  email: string;
  status: string;
  expiresAt: string;
  roles: string[];
  licenceReserved: boolean;
};
export type Member = {
  membershipId: number;
  username: string;
  email: string;
  roles: string[];
  canManageBilling: boolean;
};
export type Learning = {
  students: {
    membershipId: number;
    name: string;
    certificationId: number | null;
    certification: string;
    nameEn: string;
    nameFr: string;
    nameEs: string;
    attempts: number;
    exams: number;
    successRate: number | null;
    examSuccessRate: number | null;
    lastActivity: string | null;
  }[];
};
export const money = (n: number, lang: string) =>
  new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(
    n / 100,
  );
export function safeCheckoutUrl(value: string) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.hostname !== "checkout.stripe.com" ||
    url.username ||
    url.password
  )
    throw new Error("INVALID_CHECKOUT_URL");
  return url.href;
}

export function safePaymentRecoveryUrl(value: string) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.hostname !== "invoice.stripe.com" ||
    url.username ||
    url.password
  )
    throw Error("INVALID_PAYMENT_URL");
  return url.href;
}
