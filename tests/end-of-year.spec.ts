// Collaudo Speciale Fine Anno nel browser. Solo mock locale: nessun pagamento reale.
import { expect, test, type Page } from "@playwright/test";
const MOCK = process.env.EOY_MOCK || "http://127.0.0.1:4011";
const PATHS = { it: "/it/speciale-fine-anno", en: "/end-of-year-sale", fr: "/fr/offre-fin-annee", es: "/es/oferta-fin-de-ano" } as const;
const GUIDES = { it: "/it/guide", en: "/guide", fr: "/fr/guides", es: "/es/guias" } as const;
const MAPS = { it: "/it/mappe", en: "/maps", fr: "/fr/cartes", es: "/es/mapas" } as const;
const HOME = { it: "/it", en: "/", fr: "/fr", es: "/es" } as const;
const NAME = { it: "Speciale Fine Anno", en: "End of Year Sale", fr: "Offre de fin d'année", es: "Oferta de fin de año" } as const;
const LAUNCH = { it: "Prezzo speciale di lancio", en: "Special launch price", fr: "Prix spécial de lancement", es: "Precio especial de lanzamiento" } as const;
const SINGLE = { it: "acquistabile singolarmente", en: "available as a single purchase", fr: "disponible à l'unité", es: "disponible por separado" } as const;
const LANGS = ["it", "en", "fr", "es"] as const;
const ctl = async (b: Record<string, unknown>) => { expect((await fetch(`${MOCK}/api/__ctl`, { method: "POST", body: JSON.stringify(b) })).ok).toBeTruthy(); };
const posts = async () => (await (await fetch(`${MOCK}/api/__posts`)).json()) as { kind: string; slug: string; expected: number | null }[];
const signIn = (page: Page) => page.addInitScript(() => { try { localStorage.setItem("cq:access", "test-token-not-real"); } catch {} });
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
const shot = (page: Page, name: string, project: string, fullPage = false) => page.screenshot({ path: `test-results/eoy-${name}-${project}.png`, fullPage });

test.beforeEach(async ({ page }) => {
  await ctl({ reset: true });
  await page.addInitScript(() => { try { localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: true })); } catch {} });
});

test("banner in home nelle 4 lingue, sotto il Christmas Pack, senza scorrimento orizzontale", async ({ page }, info) => {
  for (const l of LANGS) {
    await page.goto(HOME[l]);
    const eoy = page.getByTestId("eoy-banner"), xmas = page.getByTestId("christmas-banner");
    await expect(eoy).toContainText(NAME[l]);
    await expect(eoy).toContainText("50");
    await expect(eoy).toContainText("31");
    await expect(xmas).toBeVisible();
    const [a, b] = [await xmas.boundingBox(), await eoy.boundingBox()];
    expect(a!.y + a!.height).toBeLessThanOrEqual(b!.y + 1);
    await expect(eoy.getByRole("link")).toHaveAttribute("href", PATHS[l]);
    await noOverflow(page);
    await shot(page, `home-${l}`, info.project.name);
  }
});

test("landing nelle 4 lingue: guide barrate e scontate, mappe a prezzo di lancio, countdown, condizioni", async ({ page }, info) => {
  for (const l of LANGS) {
    await page.goto(PATHS[l]);
    await expect(page.getByTestId("eoy-offer-guide")).toHaveCount(4);
    await expect(page.getByTestId("eoy-offer-map")).toHaveCount(4);
    const g = page.getByTestId("eoy-offer-guide").first();
    await expect(g.locator("s")).toContainText(/4[.,]99/);
    await expect(g.locator("strong")).toContainText(/2[.,]49/);
    const m = page.getByTestId("eoy-offer-map").first();
    await expect(m.locator("strong")).toContainText(/1[.,]49/);
    await expect(m).toContainText(LAUNCH[l]);
    await expect(m.locator("s")).toHaveCount(0);
    await expect(m).not.toContainText(/%|2[.,]99/);
    await expect(page.getByTestId("eoy-later")).toContainText(/1.*2[.,]99/);
    await expect(page.getByTestId("eoy-landing-countdown")).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await noOverflow(page);
    await shot(page, `landing-${l}`, info.project.name, true);
  }
});

test("elenchi nelle 4 lingue: guide con prezzo barrato, mappe a prezzo di lancio senza barrato", async ({ page }, info) => {
  await signIn(page);
  for (const l of LANGS) {
    await page.goto(GUIDES[l]);
    await expect(page.getByTestId("eoy-price")).toHaveCount(4);
    await noOverflow(page);
    await shot(page, `guide-${l}`, info.project.name);
    await page.goto(MAPS[l]);
    await expect(page.getByTestId("eoy-price")).toHaveCount(4);
    await expect(page.getByRole("button", { name: /1[.,]49/ })).toHaveCount(4);
    await expect(page.locator("main s")).toHaveCount(0);
    await expect(page.locator("main").last()).not.toContainText(/2[.,]49|4[.,]99/);
    await expect(page.locator("h1 + p")).toContainText(SINGLE[l]);
    await expect(page.getByText(LAUNCH[l], { exact: true })).toHaveCount(4);
    await noOverflow(page);
    await shot(page, `mappe-${l}`, info.project.name);
  }
});

test("checkout guida: importo mostrato = importo dichiarato al server; Stripe si apre", async ({ page }, info) => {
  await signIn(page);
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ status: 200, body: "stripe-stub" }));
  await page.goto("/it/guide/ccna");
  await expect(page.getByTestId("eoy-guide-price")).toContainText("4,99");
  await shot(page, "guida-dettaglio", info.project.name, true);
  await page.locator("#guide-withdrawal-consent").check();
  await page.getByRole("button", { name: /Acquista questa guida \(2,49/ }).click();
  await page.waitForURL("https://checkout.stripe.com/**");
  expect(await posts()).toEqual([{ kind: "guides", slug: "ccna", expected: 249 }]);
});

test("checkout guida: doppio clic nello stesso istante = una sola richiesta", async ({ page }) => {
  await signIn(page);
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ status: 200, body: "stripe-stub" }));
  await page.goto("/it/guide/ccna");
  await page.locator("#guide-withdrawal-consent").check();
  await page.getByRole("button", { name: /Acquista questa guida \(2,49/ }).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); b.click(); });
  await page.waitForURL("https://checkout.stripe.com/**");
  expect((await posts()).length).toBe(1);
});

test("checkout guida: gia' pagata in un'altra scheda mostra il download; pagamento in corso avvisa e lascia riprovare", async ({ page }) => {
  await signIn(page);
  const PENDING = { it: "già un pagamento in corso", en: "already in progress", fr: "déjà en cours", es: "Ya hay un pago en curso" } as const;
  await ctl({ guideCheckout: "checkout_in_progress" });
  for (const l of LANGS) {
    await page.goto(`${GUIDES[l]}/ccna`);
    await page.locator("#guide-withdrawal-consent").check();
    const buy = page.getByRole("button", { name: /2[.,]49/ });
    await buy.click();
    await expect(page.getByRole("alert").filter({ hasText: PENDING[l] })).toBeVisible();
    await expect(buy).toBeEnabled();
  }
  await ctl({ guideCheckout: "owned" });
  await page.getByRole("button", { name: /2[.,]49/ }).click();
  await expect(page.locator("#guide-withdrawal-consent")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /descarg/i })).toBeVisible();
});

test("checkout mappe: consenso, importo scontato, Stripe", async ({ page }) => {
  await signIn(page);
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ status: 200, body: "stripe-stub" }));
  await page.goto("/it/mappe");
  await page.getByRole("button", { name: /1,49/ }).first().click();
  await page.locator('input[type="checkbox"]').first().check();
  await page.getByRole("button", { name: /1,49/ }).first().click();
  await page.waitForURL("https://checkout.stripe.com/**");
  expect(await posts()).toEqual([{ kind: "maps", slug: "ccna-maps", expected: 149 }]);
});

test("fine campagna a pagina aperta: il prezzo torna pieno da solo", async ({ page }) => {
  await signIn(page);
  await page.goto("/it/guide/ccna");
  await expect(page.getByRole("button", { name: /2,49/ })).toBeVisible();
  await ctl({ state: "active", remainingMs: 4000 });
  await page.reload();
  await expect(page.getByRole("button", { name: /2,49/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /4,99/ })).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("eoy-guide-price")).toHaveCount(0);
});

test("campagna chiusa dal server mentre la pagina mostra ancora lo sconto: nessun addebito, avviso e prezzo aggiornato", async ({ page }) => {
  await signIn(page);
  await page.goto("/it/guide/ccna");
  await expect(page.getByRole("button", { name: /2,49/ })).toBeVisible();
  await ctl({ state: "ended", remainingMs: 0 });
  await page.locator("#guide-withdrawal-consent").check();
  await page.getByRole("button", { name: /2,49/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Il prezzo è cambiato" })).toBeVisible();
  await expect(page.getByRole("button", { name: /4,99/ })).toBeVisible();
  expect((await posts()).length).toBe(1);
});

test("attivazione automatica: la landing passa da 'sta per iniziare' ai prezzi senza ricaricare", async ({ page }) => {
  await ctl({ state: "upcoming", remainingMs: 7000 });
  await page.goto(PATHS.it);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("sta per iniziare");
  await expect(page.getByTestId("eoy-price")).toHaveCount(0);
  await expect(page.getByTestId("eoy-offer-guide")).toHaveCount(4, { timeout: 20000 });
});

test("spenta, backend senza campagna, errore: listino pieno e landing 404", async ({ page }) => {
  for (const c of [{ state: "disabled" }, { state: "active", fail: "404" }, { state: "active", fail: "500" }, { state: "ended", remainingMs: 0 }]) {
    await ctl({ reset: true, ...c });
    await page.goto("/it/guide");
    await expect(page.getByText("4,99").first()).toBeVisible();
    await expect(page.getByTestId("eoy-price")).toHaveCount(0);
    await expect(page.getByTestId("eoy-banner")).toHaveCount(0);
  }
  await ctl({ reset: true, state: "disabled" });
  expect((await page.goto(PATHS.it))!.status()).toBe(404);
  await ctl({ reset: true, state: "ended", remainingMs: 0 });
  await page.goto(PATHS.it);
  await expect(page.getByTestId("eoy-ended")).toBeVisible();
});

test("vendita mappe spenta: banner e landing parlano solo di guide, nessun banner in pagina mappe", async ({ page }) => {
  await ctl({ maps: false });
  await page.goto("/it");
  await expect(page.getByTestId("eoy-banner")).toContainText("Guide PDF a −50%");
  await expect(page.getByTestId("eoy-banner")).not.toContainText(/mappe/i);
  await page.goto(PATHS.it);
  await expect(page.getByTestId("eoy-offer-guide")).toHaveCount(4);
  await expect(page.getByTestId("eoy-offer-map")).toHaveCount(0);
  await signIn(page);
  await page.goto("/it/mappe");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("eoy-banner")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /1,49/ })).toHaveCount(0);
  // Significativo con la build fatta a vendita chiusa ({"maps":false}): la pagina non promette un acquisto impossibile.
  for (const l of LANGS) {
    await page.goto(MAPS[l]);
    await expect(page.locator("h1 + p")).toContainText("Premium");
    await expect(page.locator("h1 + p")).not.toContainText(SINGLE[l]);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", new RegExp(SINGLE[l]));
  }
});

test("dal 1° gennaio: mappe in vendita a 2,99 senza prezzo di lancio, guide a 4,99", async ({ page }) => {
  await signIn(page);
  await ctl({ state: "ended", remainingMs: 0 });
  for (const l of LANGS) {
    await page.goto(MAPS[l]);
    await expect(page.getByRole("button", { name: /2[.,]99/ })).toHaveCount(4);
    await expect(page.getByText(LAUNCH[l], { exact: true })).toHaveCount(0);
    await expect(page.locator("main").last()).not.toContainText(/1[.,]49/);
    await expect(page.locator("main s")).toHaveCount(0);
    await page.goto(GUIDES[l]);
    await expect(page.getByText(/4[.,]99/)).toHaveCount(4);
    await expect(page.locator("main s")).toHaveCount(0);
  }
});

test("mappe riaccese dal server: il pulsante di acquisto compare subito anche per gli anonimi, nonostante l'elenco in cache", async ({ page }) => {
  // Significativo se la build e' stata fatta con {"maps":false} nel mock: l'elenco in cache dice ancora "non in vendita".
  await page.goto("/it/mappe");
  await expect(page.getByRole("button", { name: /Acquista queste mappe \(1,49/ })).toHaveCount(4);
});

test("Premium: nessun banner ne' prezzo; Dolphin: incluso per la sua certificazione, scontato per le altre; trial: scontato", async ({ page }) => {
  await signIn(page);
  await ctl({ user: "premium" });
  await page.goto("/it/guide");
  await expect(page.getByText("Incluso in Premium").first()).toBeVisible();
  await expect(page.getByTestId("eoy-price")).toHaveCount(0);
  await expect(page.getByTestId("eoy-banner")).toHaveCount(0);
  await ctl({ user: "dolphin" });
  await page.goto("/it/mappe");
  await expect(page.getByTestId("eoy-price")).toHaveCount(3);
  await page.goto("/it/guide/ccna");
  await expect(page.getByRole("button", { name: "Scarica il PDF" })).toBeVisible();
  await expect(page.getByTestId("eoy-guide-price")).toHaveCount(0);
  await ctl({ user: "trial" });
  await page.goto("/it/guide/ccna");
  await expect(page.getByTestId("eoy-guide-price")).toBeVisible();
});

test("selettore lingua sulla landing: porta alla landing tradotta, hreflang per tutte le lingue", async ({ page }) => {
  await page.goto(PATHS.it);
  const html = await page.content();
  for (const l of LANGS) expect(html).toContain(PATHS[l]);
  for (const l of ["en", "fr", "es", "it"] as const) {
    await page.getByRole("combobox").first().selectOption(l);
    await page.waitForURL((u) => u.pathname === PATHS[l]);
    await expect(page.getByTestId("eoy-offer-guide")).toHaveCount(4);
  }
});

test("Christmas Pack: landing e prezzo invariati con Fine Anno attivo", async ({ page }) => {
  await page.goto("/it/natale");
  await expect(page.getByTestId("christmas-price")).toContainText("7,90");
  await expect(page.getByTestId("eoy-banner")).toHaveCount(0);
});

test("app Android: nessun prezzo ne' invito all'acquisto singolo in pagina mappe", async ({ page }) => {
  await signIn(page);
  await page.addInitScript(() => { try { sessionStorage.setItem("cq_twa", "1"); } catch {} });
  for (const l of LANGS) {
    await page.goto(MAPS[l]);
    await expect(page.locator('html[data-twa="1"]')).toHaveCount(1);
    await expect(page.locator("h1 + p")).toContainText("Premium");
    await expect(page.locator("h1 + p")).not.toContainText(SINGLE[l]);
    await expect(page.getByTestId("eoy-price")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /1[.,]49|2[.,]99/ })).toHaveCount(0);
  }
});
