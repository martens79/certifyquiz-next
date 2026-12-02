import test from "node:test";
import assert from "node:assert/strict";
import { businessSandboxEnabled } from "../src/features/business/gate";
import {
  safeCheckoutUrl,
  safePaymentRecoveryUrl,
  money,
} from "../src/features/business/api";
import { businessText } from "../src/features/business/copy";
import { GET, POST } from "../src/app/api/business/[...path]/route";
test("Sandbox is default off and hard-disabled in Production and hosted previews", () => {
  assert.equal(businessSandboxEnabled({}), false);
  assert.equal(
    businessSandboxEnabled({
      BUSINESS_FRONTEND_SANDBOX: "1",
      NODE_ENV: "development",
    }),
    true,
  );
  for (const environment of [
    { NODE_ENV: "production" },
    { VERCEL: "1" },
    { VERCEL_ENV: "production" },
    { RAILWAY_ENVIRONMENT_NAME: "production" },
  ])
    assert.equal(
      businessSandboxEnabled({
        BUSINESS_FRONTEND_SANDBOX: "1",
        ...environment,
      }),
      false,
    );
});
test("Checkout navigation only accepts the actual hosted Stripe HTTPS origin", () => {
  assert.equal(
    safeCheckoutUrl("https://checkout.stripe.com/c/pay/test_example"),
    "https://checkout.stripe.com/c/pay/test_example",
  );
  for (const value of [
    "javascript:alert(1)",
    "http://checkout.stripe.com/a",
    "https://checkout.stripe.com.evil.invalid/a",
    "https://user@checkout.stripe.com/a",
    "https://api.certifyquiz.com/a",
  ])
    assert.throws(() => safeCheckoutUrl(value));
  assert.equal(
    safePaymentRecoveryUrl("https://invoice.stripe.com/i/test"),
    "https://invoice.stripe.com/i/test",
  );
  assert.throws(() =>
    safePaymentRecoveryUrl("https://invoice.stripe.com.evil.invalid/i/test"),
  );
  assert.equal(money(2450, "it"), "24,50\u00a0€");
});
test("Commercial, errors and privacy copy is available in all four languages", () => {
  for (const lang of ["it", "en", "fr", "es"] as const) {
    const t = businessText(lang);
    for (const key of [
      "title",
      "education",
      "tax",
      "marginal",
      "expired",
      "used",
      "revoked",
      "mismatch",
      "monitorNotice",
      "supervisor",
      "cancelSub",
    ])
      assert.notEqual(t(key), key);
  }
});
test("Business proxy never falls back to LIVE and preserves backend status without caching", async () => {
  const original = { ...process.env },
    fetch = globalThis.fetch;
  let calls = 0;
  try {
    process.env.BUSINESS_FRONTEND_SANDBOX = "1";
    process.env.NODE_ENV = "test";
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    delete process.env.RAILWAY_ENVIRONMENT_NAME;
    process.env.BUSINESS_BACKEND_ORIGIN = "https://api.certifyquiz.com";
    globalThis.fetch = async () => {
      calls++;
      throw Error("must not fetch");
    };
    const context = { params: Promise.resolve({ path: ["quote"] }) };
    assert.equal(
      (await GET(new Request("http://127.0.0.1/api/business/quote"), context))
        .status,
      503,
    );
    assert.equal(calls, 0);
    process.env.BUSINESS_BACKEND_ORIGIN = "http://127.0.0.1:8084";
    globalThis.fetch = async (input, init) => {
      calls++;
      assert.equal(String(input), "http://127.0.0.1:8084/api/business/quote");
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer synthetic",
      );
      assert.equal(init?.cache, "no-store");
      return Response.json({ error: "NO_AVAILABLE_SEAT" }, { status: 409 });
    };
    const response = await POST(
      new Request("http://127.0.0.1/api/business/quote", {
        method: "POST",
        headers: { authorization: "Bearer synthetic" },
        body: "{}",
      }),
      context,
    );
    assert.equal(response.status, 409);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(calls, 1);
    process.env.NODE_ENV = "production";
    assert.equal(
      (await GET(new Request("http://127.0.0.1/api/business/quote"), context))
        .status,
      404,
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = fetch;
    for (const key of Object.keys(process.env))
      if (!(key in original)) delete process.env[key];
    Object.assign(process.env, original);
  }
});
