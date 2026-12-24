import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { clientComponent, clientModule } from "./helpers/client-component";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const lib = clientModule("../../src/lib/admin-sales.ts", {}, { Intl, fetch: undefined });

test("formattazione: euro in italiano, valute mai sommate, intervalli leggibili", () => {
  assert.equal(lib.formatMoney(1234567).replace(/\s/g, " "), "12.345,67 €");
  assert.equal(lib.formatMoney(null), "—");
  assert.equal(lib.formatMoneyList([{ currency: "EUR", amount_minor: 999 }, { currency: "USD", amount_minor: 1000 }]).replace(/\s/g, " "), "9,99 € · 10,00 USD");
  assert.equal(lib.formatInterval("month", 3), "trimestre");
  assert.equal(lib.formatInterval("week", 1), "settimana");
  assert.equal(lib.formatInterval("year", 1), "anno");
  assert.equal(lib.currenciesOf({ USD: 1, EUR: 2, CHF: 3 }).join(","), "EUR,CHF,USD");
});

test("query string: valori vuoti/'all'/false omessi, true come 1, caratteri codificati", () => {
  assert.equal(lib.buildQuery({ q: "a+b@x.it", status: "all", cert: "", anomalies: true, page: 2, from: null }), "?q=a%2Bb%40x.it&anomalies=1&page=2");
  assert.equal(lib.buildQuery({ status: "all" }), "");
});

test("link Stripe solo per identificativi validi; CSV con formule neutralizzate", () => {
  assert.equal(lib.stripePaymentUrl("pi_123ABC"), "https://dashboard.stripe.com/payments/pi_123ABC");
  assert.equal(lib.stripePaymentUrl("javascript:alert(1)"), null);
  assert.equal(lib.stripeSubscriptionUrl("sub_9"), "https://dashboard.stripe.com/subscriptions/sub_9");
  const csv = lib.toCsv([{ label: "a", value: (r: any) => r.a }, { label: "b", value: (r: any) => r.b }], [{ a: "=cmd()", b: "-12.50" }]);
  assert.equal(csv, "﻿a,b\r\n'=cmd(),-12.50\r\n");
  assert.equal(lib.minorToDecimal(1290), "12.90");
});

function loadPanel(fetchImpl: (url: string, init?: any) => Promise<any>, downloads: { name: string; csv: string }[]) {
  const css = new Proxy({}, { get: (_t, k) => String(k) });
  const ui = clientModule("../../src/app/admin/subscriptions/ui.tsx", { "./sales.module.css": css, "@/lib/admin-sales": salesLib(fetchImpl) }, { fetch: fetchImpl });
  return clientComponent("../../src/app/admin/subscriptions/PackagesPanel.tsx", {
    "./ui": ui, "@/lib/admin-sales": salesLib(fetchImpl),
    "@/lib/download-csv": { downloadCsvText: (name: string, csv: string) => downloads.push({ name, csv }) },
  }, { window: { alert: () => {} }, fetch: fetchImpl });
}
function salesLib(fetchImpl: any) {
  return clientModule("../../src/lib/admin-sales.ts", {}, { Intl, fetch: fetchImpl });
}

test("Dolphin: tabella dal piu' recente, filtri inviati al backend, anomalie visibili, CSV filtrato", async () => {
  const calls: { url: string; auth: string }[] = [];
  const row = {
    orderId: "ord-1", email: "buyer@example.invalid", createdAt: "2026-12-01T08:00:00Z", paidAt: "2026-12-01T08:00:00Z", refundedAt: null,
    product: "dolphin-study", productName: "Dolphin Study", orderType: "purchase", certSlug: "ccna", certName: "CCNA", lang: "it",
    currency: "EUR", amountMinor: 1290, paymentStatus: "paid", accessStatus: "none", accessSource: null, accessExpiresAt: null,
    refundedMinor: 0, disputes: 0, stripePaymentIntentId: "pi_abc", stripeCheckoutSessionId: "cs_abc",
    verifiedReceipt: true, testPayment: false, anomalies: ["PAID_WITHOUT_ACCESS"],
  };
  const fetchImpl = async (url: string, init: any = {}) => {
    calls.push({ url, auth: init.headers?.Authorization });
    if (url.includes("/filters")) return { ok: true, json: async () => ({ certifications: [{ slug: "ccna", name: "CCNA" }] }) };
    if (url.includes(".csv")) return { ok: true, headers: { get: () => null }, text: async () => "csv-body" };
    return { ok: true, json: async () => ({ ok: true, page: 1, pageSize: 25, total: 1, rows: [row] }) };
  };
  const downloads: { name: string; csv: string }[] = [];
  const Panel = loadPanel(fetchImpl, downloads);
  let r!: ReactTestRenderer;
  await act(async () => { r = create(<Panel token="fixture-token" product="dolphin-study" title="Dolphin Study" />); });
  await act(async () => { await new Promise((res) => setTimeout(res, 0)); });
  const list = calls.find((c) => c.url.includes("/packages?"))!;
  assert.ok(list, "la tabella chiede i dati al backend");
  assert.match(list.url, /^\/api\/backend\/admin\/analytics\/sales\/packages\?/);
  assert.match(list.url, /product=dolphin-study/);
  assert.match(list.url, /status=sold/);
  assert.match(list.url, /mode=live/);
  assert.equal(list.auth, "Bearer fixture-token");
  const text = JSON.stringify(r.toJSON());
  assert.match(text, /buyer@example.invalid/);
  assert.match(text, /Pagato senza accesso attivo/);
  assert.match(text, /Nessun accesso/);
  assert.match(text, /https:\/\/dashboard.stripe.com\/payments\/pi_abc/);

  const anomalies = r.root.findAll((n) => n.type === "input" && n.props.type === "checkbox")[0];
  await act(async () => { anomalies.props.onChange({ target: { checked: true } }); });
  await act(async () => { await new Promise((res) => setTimeout(res, 0)); });
  assert.match(calls.at(-1)!.url, /anomalies=1/);

  const csvButton = r.root.findAll((n) => n.type === "button" && n.children.join("") === "CSV filtrato")[0];
  await act(async () => { await csvButton.props.onClick(); });
  const csvCall = calls.find((c) => c.url.includes("/packages.csv"))!;
  assert.match(csvCall.url, /product=dolphin-study/);
  assert.match(csvCall.url, /anomalies=1/);
  assert.deepEqual(downloads, [{ name: "certifyquiz-dolphin-study-filtrato.csv", csv: "csv-body" }]);
  act(() => r.unmount());
});
