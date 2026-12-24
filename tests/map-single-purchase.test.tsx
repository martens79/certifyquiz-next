import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MapCard, PurchaseReturnBanner, type MapCardItem } from "../src/components/maps/MapOverviewGrid";
import { canDownloadMap } from "../src/lib/map-access";
import { checkoutOutcome, readPurchaseReturn, waitForPurchase, withoutPurchaseParams, CONFIRM_DELAYS_MS } from "../src/lib/map-purchase";

const ORDER = "0f9a2c4e-1b2d-4e3f-8a9b-0c1d2e3f4a5b";
const LANGS = ["it", "en", "fr", "es"] as const;
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");

test("only a well formed Stripe return is recognised", () => {
  assert.deepEqual(readPurchaseReturn(`?purchase=success&order=${ORDER}`), { kind: "success", orderId: ORDER });
  assert.deepEqual(readPurchaseReturn("?purchase=cancel"), { kind: "cancel" });
  for (const search of ["", "?purchase=success", "?purchase=success&order=../auth/me", "?purchase=success&order=1", "?order=" + ORDER, "?purchase=ok"]) {
    assert.equal(readPurchaseReturn(search), null, search);
  }
  assert.equal(
    withoutPurchaseParams(`https://www.certifyquiz.com/it/mappe?utm_source=x&purchase=success&order=${ORDER}#top`),
    "/it/mappe?utm_source=x#top"
  );
});

test("checkout responses: only the hosted Stripe page is followed", () => {
  const url = "https://checkout.stripe.com/c/pay/cs_test_1";
  assert.deepEqual(checkoutOutcome(200, { url }), { type: "redirect", url });
  for (const bad of ["http://checkout.stripe.com/x", "https://checkout.stripe.com.evil.test/x", "javascript:alert(1)", "/relative"]) {
    assert.deepEqual(checkoutOutcome(200, { url: bad }), { type: "error" }, bad);
  }
  assert.deepEqual(checkoutOutcome(409, { error: "already_has_access" }), { type: "owned" });
  assert.deepEqual(checkoutOutcome(409, { error: "checkout_in_progress" }), { type: "pending" });
  assert.deepEqual(checkoutOutcome(409, { error: "payment_pending" }), { type: "pending" });
  assert.deepEqual(checkoutOutcome(401, null), { type: "login" });
  assert.deepEqual(checkoutOutcome(400, { error: "withdrawal_consent_required" }), { type: "consent" });
  assert.deepEqual(checkoutOutcome(409, { error: "withdrawal_consent_outdated" }), { type: "consent" });
  assert.deepEqual(checkoutOutcome(503, { error: "map_purchase_unavailable" }), { type: "error" });
  assert.deepEqual(checkoutOutcome(500, { url }), { type: "error" });
});

const sequence = (...answers: Array<{ status: number; body: unknown } | Error>) => {
  const calls = { count: 0 };
  const request = async () => {
    const next = answers[Math.min(calls.count++, answers.length - 1)];
    if (next instanceof Error) throw next;
    return next;
  };
  return { request, calls };
};
const noWait = { delays: [0, 1, 1, 1], sleep: async () => {} };

test("confirmation waits through a delayed webhook, network errors and server errors", async () => {
  const s = sequence(
    new Error("offline"),
    { status: 500, body: null },
    { status: 200, body: { status: "checkout_created", accessible: false } },
    { status: 200, body: { status: "paid", accessible: true } }
  );
  assert.equal(await waitForPurchase(s.request, noWait), "paid");
  assert.equal(s.calls.count, 4);
});

test("confirmation stops on final answers and never reports success without access", async () => {
  const cases: Array<[{ status: number; body: unknown }, string, number]> = [
    [{ status: 200, body: { status: "refunded", accessible: false } }, "closed", 1],
    [{ status: 200, body: { status: "expired", accessible: false } }, "closed", 1],
    [{ status: 401, body: null }, "unauthorized", 1],
    [{ status: 404, body: null }, "not_found", 1],
    [{ status: 200, body: { status: "paid", accessible: false } }, "pending", 4],
    [{ status: 200, body: {} }, "pending", 4],
  ];
  for (const [answer, expected, attempts] of cases) {
    const s = sequence(answer);
    assert.equal(await waitForPurchase(s.request, noWait), expected);
    assert.equal(s.calls.count, attempts, expected);
  }
  const abandoned = sequence({ status: 200, body: { status: "paid", accessible: true } });
  assert.equal(await waitForPurchase(abandoned.request, { ...noWait, cancelled: () => true }), "pending");
  assert.equal(abandoned.calls.count, 0);
  assert.ok(CONFIRM_DELAYS_MS.reduce((a, b) => a + b, 0) <= 60_000, "bounded wait");
});

test("download is offered for purchased collections and not for locked ones", () => {
  for (const access of ["premium", "package", "purchased", "trial"] as const) assert.equal(canDownloadMap(access), true, access);
  assert.equal(canDownloadMap("locked"), false);
  assert.equal(canDownloadMap(undefined), false);
});

test("buy button: only when the grid offers the purchase and the collection is not already accessible", () => {
  const item: MapCardItem = {
    id: 1, slug: "ccna-maps", title: "CCNA", description: null, lang_available: true, price: 2.99, page_count: 11, map_count: 10,
    certification_slug: "ccna", certification_name: "CCNA", access: "locked", purchase_available: true, imageUrl: null,
  };
  const render = (access: MapCardItem["access"], offer: boolean, patch: Partial<MapCardItem> = {}) =>
    renderToStaticMarkup(createElement(MapCard, {
      lang: "it", item: { ...item, ...patch }, access, userStatus: "free" as never,
      ...(offer ? { purchase: { signedIn: false, onAccessChanged: () => {} } } : {}),
    }));
  const buyButton = /Acquista queste mappe \(2,99\s€\)/;
  assert.match(render("locked", true), buyButton);
  assert.match(render("trial", true), buyButton);
  assert.match(render("locked", true), /data-twa-hide="1"/);
  assert.doesNotMatch(render("locked", false), buyButton, "TWA o sessione non risolta");
  assert.doesNotMatch(render("locked", true, { purchase_available: false }), buyButton, "vendita spenta");
  for (const access of ["premium", "package", "purchased"] as const) assert.doesNotMatch(render(access, true), buyButton, access);
  const owned = render("purchased", true);
  assert.match(owned, /Acquistata/);
  assert.match(owned, /Scarica il PDF/);
});

test("return banner: localized, announced, with a login link back to the same order", () => {
  const returnTo = `/it/mappe?purchase=success&order=${ORDER}`;
  const seen = new Set<string>();
  for (const lang of LANGS) {
    const paid = decode(renderToStaticMarkup(createElement(PurchaseReturnBanner, { lang, state: { status: "paid", returnTo } })));
    assert.ok(paid.includes('role="status"') && !paid.includes("<a "), lang);
    seen.add(paid);
    const login = decode(renderToStaticMarkup(createElement(PurchaseReturnBanner, { lang, state: { status: "unauthorized", returnTo } })));
    const prefix = lang === "en" ? "" : `/${lang}`;
    assert.ok(login.includes(`href="${prefix}/login?redirect=${encodeURIComponent(returnTo)}"`), login);
    for (const status of ["verifying", "cancelled"] as const) {
      assert.ok(renderToStaticMarkup(createElement(PurchaseReturnBanner, { lang, state: { status } })).length > 60);
    }
    for (const status of ["pending", "closed", "not_found"] as const) {
      assert.ok(renderToStaticMarkup(createElement(PurchaseReturnBanner, { lang, state: { status, returnTo } })).includes(`data-purchase-status="${status}"`));
    }
  }
  assert.equal(seen.size, LANGS.length, "each language has its own text");
});
