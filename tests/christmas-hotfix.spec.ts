// Collaudo hotfix Christmas Pack (stati upcoming/active/ended/disabled/errore). Solo mock locale: nessun pagamento reale.
import { expect, test, type Page } from "@playwright/test";

const MOCK = process.env.CHRISTMAS_MOCK || "http://127.0.0.1:4010";
const PATHS = { it: "/it/natale", en: "/christmas", fr: "/fr/noel", es: "/es/navidad" } as const;
const ctl = async (body: Record<string, unknown>) => { const r = await fetch(`${MOCK}/api/__ctl`, { method: "POST", body: JSON.stringify(body) }); expect(r.ok).toBeTruthy(); };
const reset = () => ctl({ state: "upcoming", remainingMs: 49312163, statusFail: null, offersFail: null, activeFail: null, auto: true, clear: true });
const checkouts = async () => (await (await fetch(`${MOCK}/api/__checkouts`)).json()) as unknown[];

async function open(page: Page, path: string, authed = false) {
  await page.addInitScript((a) => { try { localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: true })); if (a) localStorage.setItem("cq:access", "test-token-not-real"); } catch {} }, authed);
  await page.goto(path);
}

test.beforeEach(async () => { await reset(); });

test("UPCOMING anonimo: landing completa, countdown, prezzo 7,90 / 30 giorni, 16 offerte, acquisto bloccato (4 lingue)", async ({ page }, info) => {
  for (const [lang, path] of Object.entries(PATHS)) {
    await page.goto(path);
    await expect(page.getByTestId("christmas-ended")).toHaveCount(0);
    await expect(page.getByTestId("christmas-countdown")).toBeVisible();
    await expect(page.getByTestId("christmas-opens-on")).toContainText("19");
    await expect(page.getByTestId("christmas-price")).toContainText(/7[.,]90/);
    await expect(page.getByTestId("christmas-price")).toContainText("30");
    await expect(page.locator("#xmas-cert option")).toHaveCount(17); // placeholder + 16
    await expect(page.locator("#xmas-cert option", { hasText: "Network+" })).toHaveCount(1);
    await page.selectOption("#xmas-cert", "comptia-network-plus");
    await expect(page.getByTestId("christmas-buy")).toBeDisabled();
    await page.screenshot({ path: `test-results/christmas-upcoming-${lang}-${info.project.name}.png`, fullPage: true });
  }
  expect(await checkouts()).toHaveLength(0);
});

test("UPCOMING autenticato: nessun checkout possibile (pulsante disabilitato, nessuna POST)", async ({ page }) => {
  await open(page, PATHS.it, true);
  await page.selectOption("#xmas-cert", "ccna");
  await expect(page.getByTestId("christmas-buy")).toBeDisabled();
  await page.getByTestId("christmas-buy").click({ force: true, trial: false }).catch(() => {});
  expect(await checkouts()).toHaveLength(0);
});

test("ACTIVE: countdown di chiusura, pulsante abilitato, checkout verso Stripe (mock)", async ({ page }) => {
  await ctl({ state: "active", remainingMs: 5 * 86400000 });
  await open(page, PATHS.en, true);
  await expect(page.getByTestId("christmas-opens-on")).toHaveCount(0);
  await page.selectOption("#xmas-cert", "ccna");
  await expect(page.getByTestId("christmas-buy")).toBeEnabled();
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ status: 200, body: "stripe-stub" }));
  await page.getByTestId("christmas-buy").click();
  await expect.poll(async () => (await checkouts()).length).toBe(1);
});

test("ENDED: messaggio di offerta terminata, nessun acquisto", async ({ page }) => {
  await ctl({ state: "ended", remainingMs: 0 });
  await page.goto(PATHS.fr);
  await expect(page.getByTestId("christmas-ended")).toBeVisible();
  await expect(page.getByTestId("christmas-buy")).toHaveCount(0);
});

test("ERRORE API (500 / JSON invalido / id errato / offers 500): mai 'terminata', nessun acquisto, recupero automatico", async ({ page }) => {
  // Il gate SSR resta quello reale (mock sano): si rompono solo le chiamate del BROWSER, come un'interruzione API a pagina aperta.
  let broken: "500" | "bad" | "wrongid" | "offers500" | null = "500";
  await page.route("**/api/backend/promo/christmas-2026/**", async (route) => {
    const u = route.request().url();
    if (broken === "500" && u.includes("/status")) return route.fulfill({ status: 500, body: "{}" });
    if (broken === "bad" && u.includes("/status")) return route.fulfill({ status: 200, contentType: "text/html", body: "<html>no</html>" });
    if (broken === "wrongid" && u.includes("/status")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "x", state: "ended", startsAt: 1, endsAt: 2, remainingMs: 0 }) });
    if (broken === "offers500" && u.includes("/offers")) return route.fulfill({ status: 500, body: "{}" });
    return route.continue();
  });
  for (const mode of ["500", "bad", "wrongid", "offers500"] as const) {
    broken = mode;
    await page.goto(PATHS.es);
    await expect(page.getByTestId("christmas-unavailable")).toBeVisible();
    await expect(page.getByTestId("christmas-ended")).toHaveCount(0);
    await expect(page.getByTestId("christmas-buy")).toHaveCount(0);
  }
  // recupero tramite polling (5 s in errore), senza ricaricare la pagina
  broken = null;
  await expect(page.getByTestId("christmas-countdown")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("christmas-unavailable")).toHaveCount(0);
  expect(await checkouts()).toHaveLength(0);
});

test("TRANSIZIONE upcoming -> active -> ended senza ricaricare la pagina", async ({ page }) => {
  await ctl({ state: "upcoming", remainingMs: 6000 });
  await page.goto(PATHS.it);
  await page.selectOption("#xmas-cert", "ccna");
  await expect(page.getByTestId("christmas-buy")).toBeDisabled();
  await expect(page.getByTestId("christmas-opens-on")).toBeVisible();
  // il server apre la campagna: la pagina passa ad active da sola
  await expect(page.getByTestId("christmas-opens-on")).toHaveCount(0, { timeout: 20000 });
  await page.selectOption("#xmas-cert", "ccna");
  await expect(page.getByTestId("christmas-buy")).toBeEnabled();
  await ctl({ state: "active", remainingMs: 5000 });
  await expect(page.getByTestId("christmas-ended")).toBeVisible({ timeout: 50000 });
});

test("countdown monotono: usa il tempo del server, non l'orologio del dispositivo", async ({ page }) => {
  await page.addInitScript(() => { const real = Date.now; Date.now = () => real() + 9 * 86400000; }); // orologio del dispositivo sballato
  await page.goto(PATHS.it);
  await expect(page.getByTestId("christmas-countdown")).toHaveAttribute("aria-label", /0 giorni 13 ore/);
  await expect(page.getByTestId("christmas-opens-on")).toBeVisible();
});

test("banner e card certificazione restano nascosti prima dell'apertura (solo active)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByTestId("christmas-banner")).toHaveCount(0);
  await ctl({ state: "active", remainingMs: 5 * 86400000 });
  await page.goto("/");
  await expect(page.getByTestId("christmas-banner")).toBeVisible();
});
