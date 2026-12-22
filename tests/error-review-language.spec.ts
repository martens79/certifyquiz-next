// Il ripasso errori aperto dal profilo italiano (e fr/es) resta nella lingua
// scelta: prima il middleware riportava /it/review/errors alla pagina inglese.
import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const lang of ["it", "fr", "es"]) {
  test(`/${lang}/review/errors resta in ${lang} e chiede le domande in quella lingua`, async ({ page }) => {
    const asked: string[] = [];
    await page.route("**/api/backend/**", (route) => route.fulfill({ json: {} }));
    await page.route("**/api/backend/user/error-review**", (route) => {
      asked.push(new URL(route.request().url()).searchParams.get("lang") ?? "");
      return route.fulfill({ json: { items: [], meta: { total: 0 } } });
    });
    await page.goto(`/${lang}/review/errors?limit=20`);
    await expect.poll(() => asked.at(-1), { timeout: 40_000 }).toBe(lang);
    await expect(page).toHaveURL(new RegExp(`/${lang}/review/errors\\?limit=20$`));
  });
}

test("/en/review/errors continua a reindirizzare all'indirizzo senza prefisso", async ({ request }) => {
  const res = await request.get("/en/review/errors", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toMatch(/\/review\/errors$/);
});
