// Collaudo del percorso Premium: visitatore anonimo -> login/registrazione/Google -> checkout ripreso.
// SOLO locale e mock: ogni chiamata a /api/backend, a Google OAuth, a Turnstile e a Stripe e' intercettata
// dal browser di prova. Nessun backend reale, nessun pagamento, nessun dato scritto in produzione.
//
//   npx next dev -p 3105     (con NEXT_PUBLIC_TURNSTILE_SITE_KEY impostata a un valore qualsiasi)
//   E2E_BASE_URL=http://localhost:3105 npx playwright test -c playwright.checkout-resume.config.ts
import { expect, test, type Page, type Route } from "@playwright/test";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3105";
const TOKEN = "test-token-not-real";
// In una build di produzione il service worker intercetta le chiamate e aggira page.route:
// qui si prova la pagina, non il service worker.
test.use({ serviceWorkers: "block" });
const USER = { id: 4242, username: "e2e", email: "e2e@example.test", role: "user", premium: false, trial: false };
const STRIPE_URL = "https://checkout.stripe.test/c/pay/cs_test_stub";

type Mock = {
  checkoutPosts: any[];
  funnel: any[];
  unmocked: string[];
  checkoutStatus: 200 | 401 | 500;
  loginOk: boolean;
  anonMeDelayMs: number; // ritardo della risposta 401 di /auth/me senza token (bootstrap anonimo che arriva "tardi")
  googleSetsCookie: boolean;
  meDelayMs: number; // ritardo di /auth/me con token valido (utente non ancora caricato al primo click)
  meAlways401: boolean; // sessione realmente scaduta: nemmeno il token valido viene accettato
  refreshCookie: boolean; // come il cookie HttpOnly del backend: dopo un accesso la sessione si recupera con /auth/refresh
};

async function setup(
  page: Page,
  { authed = false, checkoutStatus = 200 as Mock["checkoutStatus"], anonMeDelayMs = 0, googleSetsCookie = true } = {}
): Promise<Mock> {
  const state: Mock = { checkoutPosts: [], funnel: [], unmocked: [], checkoutStatus, loginOk: true, refreshCookie: false, anonMeDelayMs, googleSetsCookie, meAlways401: false, meDelayMs: 0 };

  await page.addInitScript(
    ({ authed, token }) => {
      // Il sito scarta gli eventi dei browser automatizzati (automated-client.ts): nel collaudo si
      // dichiara "browser normale" per poter verificare gli eventi che un utente vero produrrebbe.
      try {
        Object.defineProperty(navigator, "webdriver", { get: () => false });
        Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
      } catch {}
      try {
        localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: true }));
        if (authed && !sessionStorage.getItem("__e2e_init")) {
          localStorage.setItem("cq:access", token);
          sessionStorage.setItem("__e2e_init", "1");
        }
      } catch {}
    },
    { authed, token: TOKEN }
  );

  // Gli eventi anonimi partono con sendBeacon proprio mentre la pagina cambia: si leggono alla
  // creazione della richiesta, cosi' si contano anche se la navigazione la interrompe.
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/backend/funnel-event") {
      try {
        state.funnel.push(JSON.parse(r.postData() || "null"));
      } catch {}
    }
  });

  const json = (route: Route, status: number, body: unknown) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  await page.route("**/api/backend/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api\/backend/, "");
    const method = req.method();
    const body = (() => {
      try {
        return req.postData() ? JSON.parse(req.postData()!) : null;
      } catch {
        return null;
      }
    })();
    if (path === "/funnel-event") return json(route, 200, { ok: true }); // registrato da page.on("request")
    if (path === "/auth/me") {
      if (!state.meAlways401 && (req.headers()["authorization"] || "").includes(TOKEN)) {
        if (state.meDelayMs) await new Promise((r) => setTimeout(r, state.meDelayMs));
        return json(route, 200, { user: USER });
      }
      if (state.anonMeDelayMs) await new Promise((r) => setTimeout(r, state.anonMeDelayMs));
      return json(route, 401, { error: "unauthorized" });
    }
    if (path === "/auth/refresh") return state.refreshCookie ? json(route, 200, { ok: true, token: TOKEN }) : json(route, 401, { error: "no refresh cookie" });
    if (path === "/auth/login" && method === "POST") { if (state.loginOk) state.refreshCookie = true; return state.loginOk ? json(route, 200, { token: TOKEN }) : json(route, 401, { error: "bad" }); }
    if (path === "/auth/register" && method === "POST") { state.refreshCookie = true; return json(route, 201, { token: TOKEN, user: USER }); }
    if (path === "/billing/create-checkout-session" && method === "POST") {
      state.checkoutPosts.push(body);
      if (state.checkoutStatus !== 200) return json(route, state.checkoutStatus, { error: "mock" });
      return json(route, 200, { url: STRIPE_URL, sessionId: "cs_test_stub" });
    }
    if (method === "GET" && path === "/packages/certifications") return json(route, 200, []);
    // Banner promozionale e avvisi di aggiornamento: nessuno attivo.
    if (method === "GET" && path === "/promo/active") return json(route, 200, { success: true, campaign: null, serverNow: Date.now() });
    if (method === "GET" && path === "/content-updates") return json(route, 200, { items: [] });
    if (path === "/me/explanation-status") return json(route, 200, { used: 0, limit: 10, unlimited: false });
    if (method === "GET" && /^\/(notifications|push|analytics)/.test(path)) return json(route, 200, {});
    state.unmocked.push(`${method} ${path}`);
    return json(route, 404, { error: "mocked-404" });
  });

  // Stripe: pagina segnaposto; nessun dominio reale.
  await page.route("https://checkout.stripe.test/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<html><body><h1 id='stripe-stub'>Stripe stub</h1></body></html>" })
  );
  // Google OAuth: il "provider" rimanda subito al callback del sito; la sessione viene dal cookie di refresh.
  await page.route("https://api.certifyquiz.com/api/auth/google**", async (route) => {
    const u = new URL(route.request().url());
    const redirect = u.searchParams.get("redirect") || "/";
    if (state.googleSetsCookie) state.refreshCookie = true; // il callback Google imposta il cookie di sessione
    await route.fulfill({
      status: 302,
      headers: { location: `${BASE}/auth/callback?remember=1&redirect=${encodeURIComponent(redirect)}` },
    });
  });
  // Turnstile: widget finto che consegna subito un token.
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `window.turnstile={render:function(_e,o){setTimeout(function(){o.callback&&o.callback('e2e-token')},20);return 'w1'},reset:function(){},remove:function(){},getResponse:function(){return 'e2e-token'},isExpired:function(){return false},execute:function(){}};
             if(window.onloadTurnstileCallback){window.onloadTurnstileCallback()}`,
    })
  );
  // Qualsiasi altro host esterno non necessario resta fuori dal test.
  await page.route(/https:\/\/(www\.googletagmanager|connect\.facebook|www\.google-analytics)\./, (route) => route.abort());
  return state;
}

const loginForm = (page: Page) => page.locator("form", { has: page.locator('input[type="password"]') }).first();
async function submitLogin(page: Page) {
  const form = loginForm(page);
  await form.locator('input[type="email"]').fill("e2e@example.test");
  await form.locator('input[type="password"]').first().fill("password-di-prova");
  await form.locator('button[type="submit"]').click();
}
const events = (m: Mock, name: string) => m.funnel.filter((e) => e?.event === name);
const PRICING = "/pricing?source=guide_preview&certification_slug=ccna&cta=guide_gate";

test.describe("visitatore anonimo", () => {
  test("il pulsante dice che serve un account, non crea checkout e porta al login con ritorno", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    const cta = page.getByRole("button", { name: /log in or sign up to continue/i }).first();
    await expect(cta).toBeVisible();
    await expect(page.getByText(/free account is required/i).first()).toBeVisible();

    await cta.click();
    await page.waitForURL(/\/login/);
    const url = new URL(page.url());
    const redirect = url.searchParams.get("redirect")!;
    expect(url.searchParams.get("source")).toBe("premium_checkout");
    expect(redirect.startsWith("/")).toBe(true);
    expect(redirect.startsWith("//")).toBe(false);
    const back = new URL(redirect, BASE);
    expect(back.pathname).toBe("/pricing");
    expect(Object.fromEntries(back.searchParams)).toEqual({
      source: "guide_preview", certification_slug: "ccna", cta: "guide_gate", plan: "premium_monthly", resume: "1",
    });
    await expect(page.getByTestId("checkout-auth-banner")).toBeVisible();

    expect(m.checkoutPosts, "nessun checkout prima dell'autenticazione").toHaveLength(0);
    expect(events(m, "checkout_auth_required")).toHaveLength(1);
    expect(events(m, "checkout_attempted"), "nessun tentativo di checkout da anonimo").toHaveLength(0);
    expect(m.unmocked).toEqual([]);
  });

  test("login con email: ritorno alla pricing e checkout creato UNA volta, poi Stripe", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await submitLogin(page);

    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.checkoutPosts[0]).toMatchObject({ plan: "premium_monthly", skipTrial: false, origin_cert_slug: "ccna", lang: "en" });
    expect(m.checkoutPosts[0].checkout_request_id).toBeTruthy();
    expect(events(m, "checkout_attempted")).toHaveLength(1);
    expect(m.unmocked).toEqual([]);
    // Nessun dato personale negli eventi del percorso (l'utente di prova ha email e username riconoscibili).
    const wire = JSON.stringify(m.funnel) + JSON.stringify(m.checkoutPosts);
    expect(wire).not.toContain("example.test");
    expect(wire).not.toContain("e2e-user");
    for (const e of m.funnel) expect(Object.keys(e)).not.toContain("email");

    // Indietro da Stripe: la pricing torna senza parametri di ripresa e senza rilanciare il checkout.
    await page.goBack();
    await page.waitForURL(/\/pricing/);
    expect(new URL(page.url()).searchParams.get("resume")).toBeNull();
    expect(new URL(page.url()).searchParams.get("plan")).toBeNull();
    await page.waitForTimeout(1200);
    expect(m.checkoutPosts, "nessun secondo checkout").toHaveLength(1);
    await expect(page.getByRole("button", { name: /start premium/i }).first()).toBeEnabled();
  });

  test("login con Google: stesso percorso, un solo checkout", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await page.getByRole("link", { name: /continue with google/i }).click();
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.checkoutPosts[0].plan).toBe("premium_monthly");
    expect(m.unmocked).toEqual([]);
  });

  // Gara sul callback Google: il bootstrap anonimo di AuthProvider (/auth/me senza token) puo' ricevere
  // il suo 401 DOPO che il callback ha salvato il token.
  test("login con Google, 401 anonimo in ritardo: la sessione sopravvive e il checkout riparte una volta", async ({ page }) => {
    const m = await setup(page, { anonMeDelayMs: 2500 });
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await page.getByRole("link", { name: /continue with google/i }).click();
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.unmocked).toEqual([]);
  });

  test("ritorno da Google senza cookie di sessione: si torna al login e nessun checkout parte", async ({ page }) => {
    const m = await setup(page, { googleSetsCookie: false });
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    const back = page.waitForURL(/\/auth\/callback/);
    await page.getByRole("link", { name: /continue with google/i }).click();
    await back;
    await page.waitForURL(/\/login\?/);
    expect(new URL(page.url()).searchParams.get("redirect")).toContain("/pricing");
    expect(m.checkoutPosts).toHaveLength(0);
  });

  test("registrazione: il contesto resta nel giro login -> registrazione e il checkout riparte", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await page.locator('a[href*="register"]').first().click();
    await page.waitForURL(/register/);
    await expect(page.getByTestId("checkout-auth-banner")).toBeVisible();

    const regForm = page.locator("form", { has: page.locator('input[name="username"]') }).first();
    await regForm.locator('input[name="username"]').fill("e2e-user");
    await regForm.locator('input[name="email"]').fill("e2e@example.test");
    await regForm.locator('input[name="password"]').fill("password-di-prova-1");
    await regForm.locator('input[name="confirmPassword"]').fill("password-di-prova-1");
    await page.waitForTimeout(600); // il widget Turnstile finto consegna il token dopo pochi ms
    await regForm.locator('button[type="submit"]').click();

    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.unmocked).toEqual([]);
  });

  test("piano annuale e link promo: piano e promo sopravvivono al login", async ({ page }) => {
    const m = await setup(page);
    await page.goto("/pricing?promo=thanks1month");
    await page.getByRole("button", { name: /annual/i }).first().click();
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    const back = new URL(new URL(page.url()).searchParams.get("redirect")!, BASE);
    expect(back.searchParams.get("plan")).toBe("premium_annual");
    expect(back.searchParams.get("promo")).toBe("thanks1month");
    await submitLogin(page);
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.checkoutPosts[0]).toMatchObject({ plan: "premium_annual", skipTrial: true });
  });
});

test.describe("utente autenticato", () => {
  test("pulsante normale, doppio click = un solo checkout", async ({ page }) => {
    const m = await setup(page, { authed: true });
    await page.goto(PRICING);
    const cta = page.getByRole("button", { name: /start premium/i }).first();
    await expect(cta).toBeVisible();
    await expect(page.getByRole("button", { name: /log in or sign up/i })).toHaveCount(0);
    await cta.dblclick();
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(events(m, "checkout_auth_required")).toHaveLength(0);
  });

  test("click subito dopo l'apertura, utente ancora in caricamento ma con token: nessun giro sul login", async ({ page }) => {
    const m = await setup(page, { authed: true });
    m.meDelayMs = 1500;
    await page.goto(PRICING, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /start premium|log in or sign up/i }).first().dblclick();
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(events(m, "checkout_auth_required")).toHaveLength(0);
  });

  test("anonimo: doppio click = un solo giro sul login e un solo evento", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().dblclick();
    await page.waitForURL(/\/login/);
    expect(events(m, "checkout_auth_required")).toHaveLength(1);
    expect(m.checkoutPosts).toHaveLength(0);
  });

  test("host di prova (Preview/altro host): nessuna sessione di pagamento, avviso chiaro", async ({ page }) => {
    const m = await setup(page, { authed: true });
    const previewLike = BASE.replace("localhost", "127.0.0.2"); // non e' tra gli host abilitati al checkout
    await page.goto(`${previewLike}/pricing?source=guide_preview&certification_slug=ccna`);
    await page.getByRole("button", { name: /start premium/i }).first().click();
    await expect(page.getByRole("alert").filter({ hasText: /checkout disabled on preview/i })).toBeVisible();
    await page.waitForTimeout(800);
    expect(m.checkoutPosts, "nessuna richiesta di checkout da un host di prova").toHaveLength(0);
  });

  test("?resume=1 senza intenzione salvata (altra scheda / link copiato): nessun avvio automatico", async ({ page }) => {
    const m = await setup(page, { authed: true });
    await page.goto("/pricing?resume=1&plan=premium_annual");
    await expect(page.getByRole("alert").filter({ hasText: /signed in/i })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(m.checkoutPosts).toHaveLength(0);
    expect(new URL(page.url()).search).toBe("");
  });

  test("parametri di ripresa manipolati (piano ignoto, valore sbagliato) non avviano nulla", async ({ page }) => {
    const m = await setup(page, { authed: true });
    for (const q of ["?resume=1&plan=gratis", "?resume=yes&plan=premium_monthly", "?plan=premium_monthly"]) {
      await page.goto(`/pricing${q}`);
      await page.waitForTimeout(800);
    }
    expect(m.checkoutPosts).toHaveLength(0);
  });

  test("sessione scaduta durante la ripresa: avviso, nessun giro infinito sul login", async ({ page }) => {
    const m = await setup(page, { checkoutStatus: 401 });
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await submitLogin(page);
    await expect(page.getByRole("alert").filter({ hasText: /session expired/i })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/pricing");
    await page.waitForTimeout(1200);
    expect(m.checkoutPosts, "un solo tentativo, nessun ciclo").toHaveLength(1);
    await expect(page.getByRole("button", { name: /start premium/i }).first()).toBeEnabled();
  });

  test("sessione realmente scaduta: il token viene ancora cancellato (nessuna regressione del logout)", async ({ page }) => {
    const m = await setup(page, { authed: true });
    m.meAlways401 = true;
    await page.goto(PRICING);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("cq:access")), { timeout: 15000 }).toBeNull();
    await expect(page.getByRole("button", { name: /log in or sign up to continue/i }).first()).toBeVisible();
    expect(m.checkoutPosts).toHaveLength(0);
  });

  test("errore del server sul checkout: il pulsante si sblocca e si puo' riprovare", async ({ page }) => {
    const m = await setup(page, { authed: true, checkoutStatus: 500 });
    page.on("dialog", (d) => d.dismiss());
    await page.goto(PRICING);
    const cta = page.getByRole("button", { name: /start premium/i }).first();
    await cta.click();
    await expect.poll(() => m.checkoutPosts.length).toBe(1);
    await expect(cta).toBeEnabled();
    m.checkoutStatus = 200;
    await cta.click();
    await page.waitForURL(STRIPE_URL);
    expect(m.checkoutPosts).toHaveLength(2);
  });
});

test.describe("redirect e parametri ostili", () => {
  for (const evil of ["//evil.example", "/\\evil.example", "/%5Cevil.example", "https://evil.example", "/%2F%2Fevil.example"]) {
    test(`callback Google con redirect ${evil} resta sul sito`, async ({ page }) => {
      const m = await setup(page);
      m.refreshCookie = true; // accesso riuscito: si verifica la destinazione dopo il ritorno
      await page.goto(`/auth/callback?remember=1&redirect=${encodeURIComponent(evil)}`);
      await page.waitForLoadState("domcontentloaded");
      await page.waitForTimeout(1200);
      expect(new URL(page.url()).origin).toBe(new URL(BASE).origin);
    });
    test(`login con ?redirect=${evil} non esce dal sito`, async ({ page }) => {
      await setup(page);
      await page.goto(`/login?redirect=${encodeURIComponent(evil)}`);
      await submitLogin(page);
      await page.waitForTimeout(1500);
      expect(new URL(page.url()).origin).toBe(new URL(BASE).origin);
    });
  }
});

// Eventi diagnostici del funnel: pricing_plan_selected (un evento per scelta) e checkout_failed (solo nel ramo di errore).
// Vedi PremiumComingSoonView.tsx: nessun errore grezzo, URL Stripe o dato personale deve uscire dal browser.
test.describe("eventi diagnostici pricing_plan_selected / checkout_failed", () => {
  const noPersonalData = (m: Mock) => {
    const wire = JSON.stringify(m.funnel) + JSON.stringify(m.checkoutPosts);
    for (const needle of ["example.test", "e2e-user", TOKEN, "stripe.test", "cs_test_stub", "Failed", "mock"]) {
      expect(wire, `"${needle}" non deve comparire negli eventi`).not.toContain(needle);
    }
    for (const e of m.funnel) {
      for (const k of ["email", "username", "user_id", "token", "error", "message"]) expect(Object.keys(e)).not.toContain(k);
    }
  };

  test("scelta del piano: un solo evento per azione, con piano, certificazione e origine", async ({ page }) => {
    const m = await setup(page, { authed: true });
    await page.goto(PRICING);
    await expect(page.getByRole("button", { name: /start premium/i }).first()).toBeVisible();
    expect(events(m, "pricing_plan_selected"), "nessun evento al solo caricamento della pagina").toHaveLength(0);

    await page.getByRole("button", { name: /annual/i }).first().click();
    await expect.poll(() => events(m, "pricing_plan_selected").length).toBe(1);
    await page.getByRole("button", { name: /monthly/i }).first().click();
    await expect.poll(() => events(m, "pricing_plan_selected").length).toBe(2);
    await page.waitForTimeout(600);

    const sel = events(m, "pricing_plan_selected");
    expect(sel, "un evento per click, nessun duplicato").toHaveLength(2);
    expect(sel.map((e) => e.plan)).toEqual(["premium_annual", "premium_monthly"]);
    expect(sel[0]).toMatchObject({ cert_slug: "ccna", lang: "en", paywall_type: "guide" });
    expect(sel[0].metadata).toEqual({ plan: "premium_annual", source_page: "pricing", origin_cta_id: "guide_gate" });
    expect(new Set(sel.map((e) => e.event_id)).size, "event_id distinti").toBe(2);
    expect(m.checkoutPosts, "scegliere il piano non crea checkout").toHaveLength(0);
    expect(m.unmocked).toEqual([]);
    noPersonalData(m);
  });

  test("il piano scelto e l'origine arrivano al checkout senza eventi in piu'", async ({ page }) => {
    const m = await setup(page, { authed: true });
    await page.goto(PRICING);
    await page.getByRole("button", { name: /annual/i }).first().click();
    await page.getByRole("button", { name: /start premium/i }).first().click();
    await page.waitForURL(STRIPE_URL);
    expect(events(m, "pricing_plan_selected")).toHaveLength(1);
    expect(events(m, "checkout_attempted")).toHaveLength(1);
    expect(events(m, "checkout_failed"), "nessun checkout_failed nel percorso riuscito").toHaveLength(0);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(m.checkoutPosts[0]).toMatchObject({ plan: "premium_annual", origin_cert_slug: "ccna", paywall_type: "guide" });
    noPersonalData(m);
  });

  test("ripresa dopo il login: il piano ripristinato non e' una nuova scelta (nessun pricing_plan_selected)", async ({ page }) => {
    const m = await setup(page);
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await submitLogin(page);
    await page.waitForURL(STRIPE_URL);
    expect(events(m, "pricing_plan_selected")).toHaveLength(0);
    expect(events(m, "checkout_failed")).toHaveLength(0);
    expect(m.checkoutPosts).toHaveLength(1);
  });

  test("errore API sul checkout: un solo checkout_failed con categoria fissa, nessun redirect a Stripe", async ({ page }) => {
    const m = await setup(page, { authed: true, checkoutStatus: 500 });
    page.on("dialog", (d) => d.dismiss());
    await page.goto(PRICING);
    const cta = page.getByRole("button", { name: /start premium/i }).first();
    await cta.click();
    await expect.poll(() => events(m, "checkout_failed").length).toBe(1);
    await expect(cta).toBeEnabled();
    await page.waitForTimeout(800);

    expect(events(m, "checkout_failed")).toHaveLength(1);
    expect(m.checkoutPosts).toHaveLength(1);
    expect(new URL(page.url()).origin, "nessun redirect a Stripe").toBe(new URL(BASE).origin);
    const failed = events(m, "checkout_failed")[0];
    expect(failed).toMatchObject({ cert_slug: "ccna", lang: "en", plan: "premium_monthly", paywall_type: "guide" });
    expect(failed.metadata).toEqual({ failure_stage: "checkout_creation_or_redirect", source_page: "pricing", purchase_type: "subscription" });
    noPersonalData(m);

    // Riprovare con successo: nessun secondo checkout_failed.
    m.checkoutStatus = 200;
    await cta.click();
    await page.waitForURL(STRIPE_URL);
    expect(events(m, "checkout_failed")).toHaveLength(1);
  });

  test("risposta 200 senza URL di pagamento: stesso evento, nessun redirect", async ({ page }) => {
    const m = await setup(page, { authed: true });
    await page.route("**/api/backend/billing/create-checkout-session", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ sessionId: "cs_test_stub" }) })
    );
    page.on("dialog", (d) => d.dismiss());
    await page.goto(PRICING);
    await page.getByRole("button", { name: /start premium/i }).first().click();
    await expect.poll(() => events(m, "checkout_failed").length).toBe(1);
    expect(new URL(page.url()).origin).toBe(new URL(BASE).origin);
    noPersonalData(m);
  });

  test("sessione scaduta (401) e host di prova non producono checkout_failed", async ({ page }) => {
    const m = await setup(page, { checkoutStatus: 401 });
    await page.goto(PRICING);
    await page.getByRole("button", { name: /log in or sign up to continue/i }).first().click();
    await page.waitForURL(/\/login/);
    await submitLogin(page);
    await expect(page.getByRole("alert").filter({ hasText: /session expired/i })).toBeVisible();
    expect(events(m, "checkout_failed"), "401 e' un'autenticazione scaduta, non un errore di checkout").toHaveLength(0);
  });
});
