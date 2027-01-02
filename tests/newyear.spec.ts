// Happy New Year 2027: collaudo end-to-end SOLO locale. Ogni chiamata a /api/backend e' intercettata dal browser di prova;
// ogni host esterno (Stripe incluso) e' abortito. Nessun pagamento, nessun backend reale, nessun dato scritto.
//   (build di produzione)  API_BASE_URL=http://127.0.0.1:8080/api npx next start -p 3000   [mock-api.js attivo: serve l'offerta al server]
//   npx playwright test tests/newyear.spec.ts
import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });
const USER = { id: 4242, username: "e2e", email: "e2e@example.test", role: "user", premium: false };
const ADMIN = { ...USER, id: 999001, role: "admin" };
const FUTURE = Date.parse("2027-03-10T10:00:00Z");
const OFFER = (o: Record<string, unknown> = {}) => ({
  campaign: "new-year-2027", state: "active", enabled: true, available: true, startsAt: 1, endsAt: FUTURE, serverNow: 2, amountMinor: 490, ordinaryAmountMinor: 490, currency: "EUR", months: 2,
  terms: { headline: "h", renewal: "Dal 10 marzo 2027 il Premium si rinnova a 4,90 € al mese.", cancel: "Disdici quando vuoi dal profilo.", short: "s", text: "t" }, ...o,
});
type Opts = { authed?: boolean; user?: typeof USER; status?: unknown[]; checkout?: { status: number; body: unknown }; analytics?: { status: number; body: unknown }; offer?: unknown };
async function install(page: Page, o: Opts = {}) {
  const calls: { method: string; path: string; body: string | null }[] = [];
  const statuses = [...(o.status || [{ enrolled: false }])];
  await page.addInitScript(({ authed, user }) => {
    try {
      localStorage.setItem("lang_banner_dismissed", "1"); localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: false, ts: Date.now() }));
      if (authed) { localStorage.setItem("cq:access", "synthetic-token"); localStorage.setItem("cq_user", JSON.stringify(user)); }
      else { localStorage.removeItem("cq:access"); localStorage.removeItem("cq_user"); }
    } catch {}
  }, { authed: o.authed !== false, user: o.user || USER });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const p = url.pathname.replace(/^\/api\/backend/, "");
    calls.push({ method: route.request().method(), path: p, body: route.request().postData() });
    if (p.endsWith("/auth/me")) return o.authed === false ? route.fulfill({ status: 401, json: {} }) : route.fulfill({ json: { user: o.user || USER } });
    if (p === "/billing/newyear/offer") return route.fulfill({ json: o.offer ?? OFFER() });
    if (p === "/billing/newyear/eligibility") return route.fulfill({ json: { eligible: true, code: "OK", cohort: "new" } });
    if (p === "/billing/newyear/status") return route.fulfill({ json: statuses.length > 1 ? statuses.shift() : statuses[0] });
    if (p === "/billing/newyear/checkout") { const c = o.checkout || { status: 200, body: { url: "https://checkout.stripe.com/c/pay/cs_test_stub", id: "cs_test_stub" } }; return route.fulfill({ status: c.status, json: c.body as object }); }
    if (p === "/billing/newyear/admin/analytics") { const a = o.analytics; return route.fulfill({ status: a ? a.status : 200, json: (a ? a.body : { enrollments: 5, paid: 3, promotionalRevenueMinor: 1470, refundedMinor: 490, potentialMrrMinor: 1470, effectiveMrrMinor: 0, christmasToNewYear: 1, renewed: 0, cancelled: 1, asOfSec: 1800000000, note: "n" }) as object }); }
    if (p.startsWith("/admin/")) return route.fulfill({ status: 500, json: {} }); // gli altri pannelli admin non servono qui: errore esplicito (una risposta inventata li manderebbe in crash)
    return route.fulfill({ json: { ok: true } });
  });
  return calls;
}
const PAID = { enrolled: true, paymentState: "paid", scheduleState: "active", entitlementState: "granted", cohort: "new", accessEndsAt: Date.parse("2027-03-10T10:00:00Z"), firstRenewalAt: Date.parse("2027-03-10T10:00:00Z"), renewalAmountMinor: 490, residualSeconds: 0 };
const CONFIRMED = { en: "/happy-new-year/confirmed", it: "/it/buon-anno/confermato", fr: "/fr/bonne-annee/confirme", es: "/es/feliz-ano-nuevo/confirmado" };
const CANCELLED = { en: "/happy-new-year/cancelled", it: "/it/buon-anno/annullato", fr: "/fr/bonne-annee/annule", es: "/es/feliz-ano-nuevo/cancelado" };
const TITLE = { en: "Payment confirmed", it: "Pagamento confermato", fr: "Paiement confirmé", es: "Pago confirmado" };
const CANCEL_TITLE = { en: "Payment cancelled", it: "Pagamento annullato", fr: "Paiement annulé", es: "Pago cancelado" };

for (const lang of ["en", "it", "fr", "es"] as const) {
  test(`conferma ${lang}: prima 'verifica', poi attivo solo quando il ledger conferma; mostra data e importo del rinnovo`, async ({ page }) => {
    const calls = await install(page, { status: [{ enrolled: true, paymentState: "pending", entitlementState: "none" }, PAID] });
    await page.goto(`${CONFIRMED[lang]}?session_id=cs_test_FAKE_must_be_ignored`);
    const root = page.getByTestId("newyear-return");
    await expect(root).toHaveAttribute("data-view", "checking");
    await expect(root).toHaveAttribute("data-view", "confirmed", { timeout: 15000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(TITLE[lang]);
    await expect(page.getByTestId("newyear-return-terms")).toContainText(/490|4[,.]90/);
    expect(calls.filter((c) => c.method !== "GET" && !c.path.includes("funnel") && !c.path.includes("analytics"))).toEqual([]); // la pagina non scrive nulla
    expect(calls.some((c) => c.body && /cs_test_FAKE/.test(c.body))).toBe(false); // il session_id dell'URL non viene mai inviato
  });
  test(`annullamento ${lang}: nessun addebito, nessuna scrittura, link per riprovare`, async ({ page }) => {
    const calls = await install(page);
    await page.goto(CANCELLED[lang]);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(CANCEL_TITLE[lang]);
    await expect(page.getByTestId("newyear-cancelled").getByRole("link").first()).toBeVisible();
    expect(calls.filter((c) => c.path.startsWith("/billing/newyear"))).toEqual([]);
  });
}
test("conferma: se il pagamento non risulta entro il tempo massimo → 'verifica in corso', mai 'attivo'", async ({ page }) => {
  await page.clock.install();
  await install(page, { status: [{ enrolled: true, paymentState: "pending", entitlementState: "none" }] });
  await page.goto(CONFIRMED.it);
  for (let i = 0; i < 25; i++) { await page.clock.fastForward(3100); await page.waitForTimeout(120); } // pausa reale: lascia risolvere la fetch tra un tick e l'altro
  await expect(page.getByTestId("newyear-return")).toHaveAttribute("data-view", "delayed");
});
test("conferma: rimborsato → 'acquisto non attivo'; non autenticato → accedi", async ({ page }) => {
  await install(page, { status: [{ enrolled: true, paymentState: "refunded", entitlementState: "revoked", accessEndsAt: 1 }] });
  await page.goto(CONFIRMED.en);
  await expect(page.getByTestId("newyear-return")).toHaveAttribute("data-view", "refunded");
  const p2 = await page.context().newPage(); await install(p2, { authed: false });
  await p2.goto(CONFIRMED.en);
  await expect(p2.getByTestId("newyear-return")).toHaveAttribute("data-view", "signin");
});
test("landing: il client invia solo la lingua e apre solo un URL checkout.stripe.com", async ({ page }) => {
  const calls = await install(page);
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<h1>stripe stub</h1>" }));
  await page.goto("/it/buon-anno");
  await expect(page.getByTestId("newyear-price")).toContainText(/4,90/);
  await expect(page.getByTestId("newyear-terms")).toContainText("10 marzo 2027");
  await expect(page.getByTestId("newyear-purchase-limit")).toContainText("una sola volta per account");
  await page.getByRole("button", { name: /Attiva 2 mesi/ }).click();
  await expect.poll(() => calls.some((c) => c.path === "/billing/newyear/checkout")).toBe(true);
  const post = calls.find((c) => c.path === "/billing/newyear/checkout")!;
  expect(JSON.parse(post.body || "{}")).toEqual({ lang: "it" });
});
test("landing: URL di checkout non Stripe → errore, nessuna navigazione", async ({ page }) => {
  await install(page, { checkout: { status: 200, body: { url: "https://evil.example/pay", id: "x" } } });
  await page.goto("/it/buon-anno");
  await page.getByRole("button", { name: /Attiva 2 mesi/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  expect(new URL(page.url()).hostname).toBe("localhost");
});
test("landing: utente non idoneo → pulsante disabilitato con motivo", async ({ page }) => {
  await install(page);
  await page.unroute("**/*");
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url()); if (!["127.0.0.1", "localhost"].includes(u.hostname)) return route.abort();
    if (u.pathname.endsWith("/billing/newyear/eligibility")) return route.fulfill({ json: { eligible: false, code: "SUBSCRIPTION_ACTIVE" } });
    if (u.pathname.endsWith("/billing/newyear/offer")) return route.fulfill({ json: OFFER() });
    if (u.pathname.endsWith("/auth/me")) return route.fulfill({ json: { user: USER } });
    return u.pathname.startsWith("/api/") ? route.fulfill({ json: { ok: true } }) : route.continue();
  });
  await page.goto("/it/buon-anno");
  await expect(page.getByRole("button", { name: /Attiva 2 mesi/ })).toBeDisabled();
  await expect(page.getByText("Hai già un abbonamento Premium attivo.")).toBeVisible();
});
test("admin: tab Happy New Year con gli aggregati del ledger; ledger non attivo → messaggio chiaro", async ({ page }) => {
  await install(page, { user: ADMIN });
  await page.goto("/admin");
  await page.getByRole("navigation", { name: "Amministrazione" }).getByRole("combobox").selectOption({ label: "Abbonamenti" });
  await expect(async () => { await page.getByRole("tab", { name: "Happy New Year" }).click({ timeout: 2000 }); await expect(page.getByTestId("newyear-panel")).toBeVisible({ timeout: 2000 }); }).toPass({ timeout: 20000 }); // il client admin si rimonta mentre l'auth si assesta
  await expect(page.getByTestId("newyear-panel")).toContainText("Ricavo promozionale");
  await expect(page.getByTestId("newyear-panel")).toContainText(/14,70/);
  const p2 = await page.context().newPage(); await install(p2, { user: ADMIN, analytics: { status: 503, body: { code: "LEDGER_NOT_READY" } } });
  await p2.goto("/admin"); await p2.getByRole("navigation", { name: "Amministrazione" }).getByRole("combobox").selectOption({ label: "Abbonamenti" }); await expect(async () => { await p2.getByRole("tab", { name: "Happy New Year" }).click({ timeout: 2000 }); await expect(p2.getByText(/Ledger New Year non attivo/)).toBeVisible({ timeout: 2000 }); }).toPass({ timeout: 20000 });
  await expect(p2.getByText(/Ledger New Year non attivo/)).toBeVisible();
});

test("landing: countdown basato sull'ora del server, visibile in 4 lingue", async ({ page }) => {
  for (const [path, label] of [["/it/buon-anno", "L'offerta termina tra"], ["/happy-new-year", "Offer ends in"], ["/fr/bonne-annee", "L'offre se termine dans"], ["/es/feliz-ano-nuevo", "La oferta termina en"]]) {
    await install(page, { offer: OFFER({ serverNow: Date.parse("2027-01-10T10:00:00Z"), endsAt: Date.parse("2027-02-01T00:00:00+01:00") }) });
    await page.goto(path);
    await expect(page.getByTestId("newyear-countdown")).toContainText(label);
  }
});

/** La home usa altri endpoint: senza dati plausibili non si idrata, e un "nessun banner" sarebbe un falso PASS. */
async function homeData(page: Page) {
  await page.route(/\/home-stats/, (r) => r.fulfill({ json: { questions: 25000, topics: 900, certifications: 60 } }));
  await page.route(/\/api\/.*promo\/active/, (r) => r.fulfill({ json: { success: true, campaign: { id: "new-year-2027", state: "active", remainingMs: 9e8, amountMinor: null, currency: "EUR" } } }));
}

test("dopo il 31 dicembre: in home compare solo Happy New Year, non Christmas Pack ne' Speciale Fine Anno", async ({ page }) => {
  await install(page); await homeData(page);
  await page.route(/\/api\/.*promo\/(christmas|end-of-year)/, (route) => route.fulfill({ json: { state: "ended", enabled: true, startsAt: 1, endsAt: Date.parse("2027-01-01T00:00:00+01:00"), serverNow: Date.parse("2027-01-02T09:00:00+01:00") } }));
  await page.goto("/it");
  await expect(page.getByTestId("newyear-banner")).toBeVisible();
  await expect(page.locator('[data-testid*="christmas"], [data-testid*="end-of-year"], [data-testid*="endofyear"]')).toHaveCount(0);
  await expect(page.getByText(/Christmas Pack|Speciale Fine Anno/)).toHaveCount(0);
});
test("campagna spenta: nessun banner in home", async ({ page }) => {
  await install(page, { offer: { campaign: "new-year-2027", state: "disabled", enabled: false, available: false } }); await homeData(page);
  await page.goto("/it"); await page.waitForTimeout(1500); await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("newyear-banner")).toHaveCount(0);
});
test("app Android (TWA): nessun banner, nessun pulsante di acquisto", async ({ page }) => {
  await install(page); await homeData(page);
  await page.addInitScript(() => { try { sessionStorage.setItem("cq_twa", "1"); } catch {} });
  for (const path of ["/it", "/it/buon-anno"]) {
    await page.goto(path); await expect(page.locator('html[data-twa="1"]')).toHaveCount(1);
    await expect(page.getByTestId("newyear-banner")).toHaveCount(0); await expect(page.getByTestId("newyear-checkout")).toHaveCount(0);
  }
});
