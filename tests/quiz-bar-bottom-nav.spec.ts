import { expect, test } from "@playwright/test";

// Su mobile la navigazione in basso copriva "Avanti" e "Termina" dove il quiz e'
// dentro una pagina normale (ripasso errori, Review Module). API intercettata.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });

// Telefoni piccoli, medi e grandi.
for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932]]) {
  test(`ripasso errori ${width}x${height}: Next e See result non sono coperti`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/backend/**", (route) => route.fulfill({ json: {} }));
    await page.route("**/api/backend/user/error-review**", (route) =>
      route.fulfill({
        json: {
          items: [1, 2].map((i) => ({
            id: i,
            question: `Synthetic review question ${i}`,
            answers: [
              { id: i * 10 + 1, answer_text: `Right ${i}`, is_correct: 1 },
              { id: i * 10 + 2, answer_text: `Wrong ${i}`, is_correct: 0 },
            ],
          })),
        },
      })
    );
    await page.goto("/en/review/errors");
    await page.getByRole("button", { name: /^(Reject|Rifiuta)$/ }).click({ timeout: 20_000 });

    const uncovered = async (name: RegExp) => {
      const button = page.getByRole("button", { name }).first();
      await expect(button).toBeVisible();
      const onTop = await button.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return hit === el || el.contains(hit);
      });
      expect(onTop, `${name} must not be covered`).toBe(true);
      return button;
    };
    // Il tasto di fine quiz compare sull'ultima domanda, al posto di Next.
    await (await uncovered(/^Next/)).tap();
    await uncovered(/^(See result|Finish exam)/);
    await expect(page.locator("[data-bottom-nav]")).toBeHidden();
  });
}

test("fuori dal quiz la navigazione mobile resta", async ({ page }) => {
  await page.route("**/api/backend/**", (route) => route.fulfill({ json: {} }));
  await page.goto("/en");
  await expect(page.locator("[data-bottom-nav]")).toBeVisible({ timeout: 30_000 });
});
