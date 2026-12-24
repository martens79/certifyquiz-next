import { expect, test, type Page } from "@playwright/test";

const ON = process.env.CCNA_SELECTOR === "on";
const payload = (v: "v1.1" | "v2.0", confirm: boolean) => ({
  poolTotal: 100, purpose: "mock_exam", ...(confirm ? { blueprint: "2.0" } : {}), spec: { questions: 2, served: 2, durationSec: 7200 },
  questions: [0, 1].map((i) => ({ id: (v === "v2.0" ? 8000 : 7000) + i, topic_id: 85, certification_id: 10, question: `Synthetic ${v} question ${i + 1}`, answers: ["Alpha", "Beta", "Gamma", "Delta"].map((text, k) => ({ id: 100 * i + k + 1, text })) })),
});

async function setup(page: Page, backend: "on" | "off" | "pool" = "on") {
  const calls: string[] = [];
  await page.addInitScript(() => { try { localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: false })); } catch { /* facoltativo */ } });
  await page.route("**/api/backend/**", (r) => r.fulfill({ json: {} }));
  await page.route("**/api/backend/auth/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: "{}" }));
  await page.route("**/api/backend/question-pool/**", (r) => r.fulfill({ json: { poolTotal: 100 } }));
  await page.route("**/api/backend/mock-exam/questions/**", (r) => {
    const u = new URL(r.request().url()); calls.push(u.search);
    const v2 = u.searchParams.get("blueprint") === "2.0";
    if (v2 && backend === "pool") return r.fulfill({ status: 503, json: { error: "MOCK_EXAM_TEMPORARILY_UNAVAILABLE", code: "CCNA_V2_BLUEPRINT_POOL_TOO_SMALL" } });
    return r.fulfill({ json: v2 && backend === "on" ? payload("v2.0", true) : payload("v1.1", false) });
  });
  return calls;
}

test.describe("selettore spento", () => {
  test.skip(ON, "richiede una build senza flag");
  for (const url of ["/en/quiz/ccna/mock-exam", "/en/quiz/ccna/mock-exam?blueprint=2.0"]) {
    test(`come oggi: ${url}`, async ({ page }) => {
      const calls = await setup(page); await page.goto(url);
      await expect(page.getByText(/Synthetic v1\.1 question/).first()).toBeVisible({ timeout: 40000 });
      await expect(page.getByText("Which exam version")).toHaveCount(0);
      expect(calls).toEqual(["?lang=en"]);
    });
  }
});

test.describe("selettore acceso", () => {
  test.skip(!ON, "richiede una build con il flag");
  test("la scelta precede l'avvio, v1.1 fa la richiesta di sempre", async ({ page }) => {
    const calls = await setup(page); await page.goto("/en/quiz/ccna/mock-exam");
    await expect(page.getByRole("heading", { name: "Which exam version are you preparing for?" })).toBeVisible({ timeout: 40000 });
    expect(calls).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: /CCNA v1\.1/ }).click();
    await expect(page.getByText(/Synthetic v1\.1 question/).first()).toBeVisible({ timeout: 40000 });
    expect(calls).toEqual(["?lang=en"]);
  });
  test("v2.0 da tastiera, resiste al ricaricamento, sessioni separate", async ({ page }) => {
    const calls = await setup(page); await page.goto("/en/quiz/ccna/mock-exam");
    const b = page.getByRole("button", { name: /CCNA v2\.0/ }); await expect(b).toBeVisible({ timeout: 40000 }); await b.focus(); await page.keyboard.press("Enter");
    await expect(page.getByText(/Synthetic v2\.0 question/).first()).toBeVisible({ timeout: 40000 });
    expect(new URL(page.url()).searchParams.get("blueprint")).toBe("2.0"); expect(calls).toEqual(["?lang=en&blueprint=2.0"]);
    await page.reload(); await expect(page.getByText(/Synthetic v2\.0 question/).first()).toBeVisible({ timeout: 40000 });
    await page.getByRole("button", { name: "Change version" }).click(); await page.getByRole("button", { name: /CCNA v1\.1/ }).click();
    await expect(page.getByText(/Synthetic v1\.1 question/).first()).toBeVisible({ timeout: 40000 });
    await expect(page.getByText(/Synthetic v2\.0 question/)).toHaveCount(0);
  });
  for (const backend of ["off", "pool"] as const) test(`backend ${backend === "off" ? "spento" : "senza domande sufficienti"}: messaggio, mai domande v1.1 come v2.0`, async ({ page }) => {
    await setup(page, backend); await page.goto("/en/quiz/ccna/mock-exam?blueprint=2.0");
    await expect(page.getByText(/v2\.0 mock exam isn't available/).first()).toBeVisible({ timeout: 40000 });
    await expect(page.getByText(/Synthetic v1\.1 question/)).toHaveCount(0);
  });
  test("altra certificazione: nessuna scelta", async ({ page }) => {
    const calls = await setup(page); await page.goto("/en/quiz/cissp/mock-exam?blueprint=2.0");
    await expect(page.getByText(/Synthetic v1\.1 question/).first()).toBeVisible({ timeout: 40000 });
    await expect(page.getByText("Which exam version")).toHaveCount(0); expect(calls).toEqual(["?lang=en"]);
  });
});
