import { expect, test } from "@playwright/test";
import { FakeBackend, TOPIC_ID, dismissCookieBanner } from "./helpers/quiz-session-backend";

// Browser traffic is intercepted; no real questions, users or purchases.
const assessmentQuestions = Array.from({ length: 10 }, (_, i) => {
  const id = 10001 + i;
  return { id, topic_id: TOPIC_ID, certification_id: 10, question: "Synthetic question #" + id, question_type: "standard",
    answers: [1, 2, 3, 4].map(n => ({ id: id * 10 + n, text: "Answer " + n + " of " + id })) };
});

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });

for (const lang of ["it", "en", "fr", "es"]) {
  const cases = [
    { name: "mixed training", path: "/" + lang + "/quiz/ccna/mixed", bank: "/api/backend/questions-mixed/10" },
    { name: "mock exam", path: "/" + lang + "/quiz/ccna/mock-exam", bank: "/api/backend/mock-exam/questions/10" },
    { name: "topic training", path: "/" + lang + "/quiz/topic/" + TOPIC_ID, bank: "/api/backend/questions/" + TOPIC_ID },
    { name: "mixed assessment", path: "/" + lang + "/quiz/ccna/mixed?mode=assessment", bank: "/api/backend/assessment/questions/10" },
    { name: "topic assessment", path: "/" + lang + "/quiz/topic/" + TOPIC_ID + "?mode=assessment", bank: "/api/backend/assessment/topics/" + TOPIC_ID + "/questions" },
  ];
  for (const c of cases) {
    test(lang + " " + c.name + " uses the correct bank and language", async ({ page }) => {
      const backend = new FakeBackend();
      await backend.install(page);
      await page.route("**/api/backend/assessment/**", route => route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ questions: assessmentQuestions, poolTotal: 10, purpose: "assessment" }),
      }));
      const requested: URL[] = [];
      page.on("request", r => {
        const url = new URL(r.url());
        if (url.pathname === c.bank) requested.push(url);
      });
      await page.goto(c.path, { waitUntil: "domcontentloaded" });
      await dismissCookieBanner(page);
      await expect(page.getByText(/^Synthetic question #\d+$/).first()).toBeVisible({ timeout: 60_000 });
      expect(requested.length).toBeGreaterThan(0);
      expect(requested.every(url => url.searchParams.get("lang") === lang)).toBe(true);
    });
  }
}
