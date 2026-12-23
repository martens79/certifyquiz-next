import { test, expect } from "@playwright/test";
// Percorso completo su backend reale isolato: esame da 80 domande fino al risultato e assessment su 9 argomenti.
// APPLE_RELEASE_SANDBOX=1 APPLE_MOCK_ENABLED=1 APPLE_TEST_TOKEN=<e2e-token.txt> E2E_BASE_URL=http://localhost:3474 npx playwright test tests/apple-mock-journey.spec.ts
test.use({ channel: "chrome", serviceWorkers: "block", actionTimeout: 8_000 });
test.setTimeout(150_000);
test.skip(!process.env.APPLE_RELEASE_SANDBOX || !process.env.APPLE_MOCK_ENABLED || !process.env.APPLE_TEST_TOKEN, "Richiede il backend isolato con ACSP_BLUEPRINT_ENABLED=1.");
type Q = { id: number; topic_id: number; question: string; answers: { id: number; text: string }[] };

test.beforeEach(async ({ page }) => {
  // Utente Free registrato: utente e token locali creati da tools/acsp-release/cloud/seed-e2e.cjs (backend).
  // Gli ospiti, dopo poche domande, incontrano l'invito alla registrazione: regola invariata.
  // Solo lo stato del limite spiegazioni è simulato (le sue tabelle non fanno parte del DB ridotto).
  await page.route("**/api/backend/me/explanation-status**", r => r.fulfill({ json: { unlimited: false, remaining: 10, limit: 10, postGate: { hardLocked: false, used: 0, limit: 5 } } }));
  await page.addInitScript(token => { localStorage.setItem("cq:access", token); localStorage.setItem("lang_banner_dismissed", "1"); localStorage.setItem("cookie-consent", "rejected"); }, process.env.APPLE_TEST_TOKEN ?? "");
});

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]] as const) {
  test(`${name}: 80-question mock exam reaches the result without early feedback`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const loaded = page.waitForResponse(r => r.url().includes("/mock-exam/questions/74") && r.status() === 200);
    await page.goto("/it/quiz/apple-device-support/mock-exam");
    const { questions } = (await (await loaded).json()) as { questions: Q[] };
    expect(questions).toHaveLength(80);
    expect(new Set(questions.map(q => q.topic_id)).size).toBe(9);
    await page.screenshot({ path: `test-results/apple-mock-${name}-start.png` });
    const byText = new Map(questions.map(q => [q.question.trim(), q]));
    for (let i = 0; i < 80; i += 1) {
      const body = await page.locator("body").innerText();
      const current = [...byText.values()].find(q => body.includes(q.question.trim()));
      expect(current, `domanda ${i + 1} visibile`).toBeTruthy();
      byText.delete(current!.question.trim());
      await page.getByText(current!.answers[i % 4].text, { exact: true }).first().click();
      if (i < 79) await page.getByRole("button", { name: /^Avanti/ }).first().click();
      else await page.getByRole("button", { name: /Termina esame/ }).first().click();
    }
    await expect(page.getByRole("heading", { name: "Risultato esame" })).toBeVisible();
    await expect(page.locator("body")).toContainText(/Punteggio [1-9]\d?% · 80 domande/);
    await page.screenshot({ path: `test-results/apple-mock-${name}-result.png`, fullPage: false });
  });
}

test("assessment: ten questions covering all nine topics", async ({ page }) => {
  const loaded = page.waitForResponse(r => r.url().includes("/assessment/questions/74") && r.status() === 200);
  await page.goto("/it/quiz/apple-device-support/mixed?mode=assessment");
  const { questions } = (await (await loaded).json()) as { questions: Q[] };
  expect(questions).toHaveLength(10);
  expect(new Set(questions.map(q => q.topic_id)).size).toBe(9);
  await page.screenshot({ path: "test-results/apple-assessment.png" });
});
