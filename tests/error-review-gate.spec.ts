import { expect, test, type Page } from "@playwright/test";

// Paywall Phase 2: il Ripasso Errori e' Premium e lo decide il server.
// La pagina deve riflettere 401/403 con un gate (nessun errore generico e
// nessun contenuto) e continuare a funzionare con 200. API intercettata.

// Il service worker dell'app aggirerebbe le route finte di questi test.
test.use({ serviceWorkers: "block" });

async function serve(page: Page, status: number, body: unknown) {
  await page.route("**/api/backend/user/error-review**", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) })
  );
}

test("403 (FREE / package senza Premium): gate Premium con CTA verso pricing", async ({ page }) => {
  await serve(page, 403, { error: "ERROR_REVIEW_PREMIUM_REQUIRED" });
  // URL canonico usato dal profilo (reviewErrorsPath): /it/review/errors vi reindirizza.
  await page.goto("/review/errors");
  await expect(page.getByText("Error review is included in Premium")).toBeVisible({ timeout: 40_000 });
  const cta = page.getByRole("link", { name: "Explore Premium" });
  await expect(cta).toHaveAttribute("href", /\/pricing\?source=error_review_gate(&|$)/);
  await expect(page.getByText("No questions.")).toHaveCount(0);
});

test("401 (anonymous): gate con CTA di login", async ({ page }) => {
  await serve(page, 401, { error: "UNAUTHORIZED" });
  await page.goto("/en/review/errors");
  await expect(page.getByText("Error review is included in Premium")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("link", { name: "Log in to continue" })).toHaveAttribute("href", /\/en\/login\?redirect=/);
});

test("200 (Premium): la pagina mostra il ripasso come prima", async ({ page }) => {
  await serve(page, 200, {
    items: [
      {
        id: 1,
        question: "Domanda sintetica di ripasso?",
        explanation: "Spiegazione sintetica",
        answers: [
          { id: 11, answer_text: "Giusta", is_correct: 1 },
          { id: 12, answer_text: "Sbagliata", is_correct: 0 },
        ],
      },
    ],
    meta: { total: 1 },
  });
  await page.goto("/review/errors");
  await expect(page.getByText("Domanda sintetica di ripasso?")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText("Error review is included in Premium")).toHaveCount(0);
});

// Regressione: oltre la quinta risposta un utente autenticato veniva trattato
// da ospite e vedeva il muro di registrazione.
for (const premium of [true, false]) {
  test(`200 (${premium ? "Premium" : "package con mistake_review"}): oltre 5 risposte, nessuna richiesta di registrazione`, async ({ page }) => {
    // Registrata per prima: le route specifiche qui sotto hanno la precedenza.
    await page.route("**/api/backend/**", (route) => route.fulfill({ json: {} }));
    await serve(page, 200, {
      items: Array.from({ length: 8 }, (_, i) => ({
        id: i + 1,
        question: `Synthetic review question ${i + 1}`,
        explanation: "Synthetic explanation",
        answers: [
          { id: (i + 1) * 10 + 1, answer_text: `Right ${i + 1}`, is_correct: 1 },
          { id: (i + 1) * 10 + 2, answer_text: `Wrong ${i + 1}`, is_correct: 0 },
        ],
      })),
      meta: { total: 8 },
    });
    await page.route("**/api/backend/auth/me", (route) =>
      route.fulfill({ json: { user: { id: 42, role: "user", premium, username: "fixture", email: "fixture@example.test" } } })
    );
    // Come il server risponde senza certificazione a chi ha esaurito la quota
    // Free: la pagina di ripasso non deve bloccare chi ha diritto al ripasso.
    let statusAsked = 0;
    await page.route("**/api/backend/me/explanation-status**", (route) => {
      statusAsked++;
      return route.fulfill({
        json: { unlimited: premium, remaining: 0, used: 10, limit: 10, postGate: { applicable: !premium, used: 5, limit: 5, remaining: 0, hardLocked: !premium } },
      });
    });
    await page.route("**/api/backend/answers/check", (route) => {
      const { question_id, answer_id } = route.request().postDataJSON();
      return route.fulfill({
        json: {
          question_id, answerId: answer_id, correct: true, correct_answer_id: answer_id, explanation: "Synthetic explanation",
          explanation_access: { granted: true, reason: premium ? "premium" : "package", remaining: null, limit: 10, unlimited: true },
        },
      });
    });
    await page.addInitScript(() => localStorage.setItem("cq:access", "local-fixture-token"));
    await page.goto("/en/review/errors");
    await page.getByRole("button", { name: /^(Reject|Rifiuta)$/ }).click({ timeout: 20_000 });
    for (let i = 0; i < 7; i++) {
      await page.getByRole("button", { name: /^Right \d+$/ }).click({ timeout: 20_000 });
      await page.getByRole("button", { name: /^Next/ }).click();
    }
    await expect(page.getByRole("button", { name: /^Right \d+$/ })).toBeVisible();
    await expect(page.getByText("Create a free account to keep going")).toHaveCount(0);
  });
}
