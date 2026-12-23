import { expect, test, type Page } from "@playwright/test";

const LANGS = {
  it: { path: "/it/certificazioni/google-cloud-digital-leader", soon: "In preparazione", count: /90/ },
  en: { path: "/certifications/google-cloud-digital-leader", soon: "In preparation", count: /90/ },
  fr: { path: "/fr/certifications/google-cloud-digital-leader", soon: "En préparation", count: /90/ },
  es: { path: "/es/certificaciones/google-cloud-digital-leader", soon: "En preparación", count: /60/ },
} as const;

async function open(page: Page, path: string, account: "guest" | "free" | "premium") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((token) => {
    localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: false }));
    localStorage.setItem("lang_banner_dismissed", "1");
    if (token !== "guest") localStorage.setItem("cq:access", token);
  }, account);
  await page.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
  const res = await page.goto(path);
  expect(res?.status()).toBe(200);
  await page.waitForLoadState("networkidle");
  return errors;
}

for (const [lang, x] of Object.entries(LANGS)) for (const account of ["guest", "free", "premium"] as const) {
  test(`${lang} ${account}: argomenti in preparazione non avviabili, tre topic attivi, layout integro`, async ({ page }) => {
    const errors = await open(page, x.path, account);
    const main = page.locator("main").first();
    const cards = page.locator("[data-upcoming-topic]");
    await expect(cards).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const card = cards.nth(i);
      await expect(card.getByText(x.soon, { exact: true })).toBeVisible();
      const button = card.getByRole("button");
      await expect(button).toBeDisabled();
      await expect(card.locator("a")).toHaveCount(0);
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // Un clic forzato non deve cambiare pagina ne' inviare richieste di quiz.
    const calls: string[] = [];
    page.on("request", (r) => { if (/quiz|questions|attempt|progress/.test(new URL(r.url()).pathname)) calls.push(r.url()); });
    const before = page.url();
    await cards.first().getByRole("button").click({ force: true });
    await page.waitForTimeout(300);
    expect(page.url()).toBe(before);
    expect(calls).toEqual([]);
    // I tre topic esistenti restano gli unici collegamenti a un argomento.
    const topicLinks = await main.locator(`a[href^="${x.path}/"]`).evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))].filter((h) => !/ripass|review|revision|repaso|scenari|escenario/.test(h)));
    expect(topicLinks).toHaveLength(3);
    await expect(main).toContainText(x.count);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("SEO: canonical, robots e hreflang nelle quattro lingue", async ({ page }) => {
  for (const x of Object.values(LANGS)) {
    await open(page, x.path, "guest");
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toBe(`https://www.certifyquiz.com${x.path}`);
    expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBeGreaterThanOrEqual(4);
    expect(await page.locator("h1").count()).toBe(1);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(" ");
    expect(ld).toContain("FAQPage");
  }
});
