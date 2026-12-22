// Profile card "Error review": the button mirrors the server's answer, so package
// owners whose package includes mistake_review can use it. API fully mocked.
// Needs NEXT_PUBLIC_FEATURE_ERROR_REVIEW=1.
import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

async function open(page: Page, user: { premium: boolean; role?: string }, status: number) {
  const calls: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("cq:access", "local-fixture-token");
    localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: true }));
  });
  await page.route("**/api/backend/**", (route) => route.fulfill({ json: {} }));
  await page.route("**/api/backend/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 42, username: "fixture", email: "fixture@example.test", role: "user", ...user } } })
  );
  await page.route("**/api/backend/user/error-review**", (route) => {
    calls.push(route.request().url());
    return route.fulfill({ status, json: status === 200 ? { items: [], meta: { total: 0 } } : { error: "x" } });
  });
  await page.goto("/it/profile");
  await expect(page.getByText("fixture@example.test")).toBeVisible({ timeout: 60_000 });
  return calls;
}

const link = (page: Page) => page.getByRole("link", { name: "Ripassa ora" });
const locked = (page: Page) => page.getByRole("button", { name: "Ripassa ora" });
const badge = (page: Page) => page.getByText("Solo Premium", { exact: true });

async function expectOpen(page: Page) {
  await expect(link(page)).toHaveAttribute("href", "/it/review/errors?limit=20");
  await expect(locked(page)).toHaveCount(0);
  await expect(badge(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sblocca Premium" })).toHaveCount(0);
}

test("Premium: pulsante attivo senza interrogare il server", async ({ page }) => {
  const calls = await open(page, { premium: true }, 500);
  await expectOpen(page);
  expect(calls).toHaveLength(0);
});

test("pacchetto con mistake_review (server 200): pulsante attivo", async ({ page }) => {
  await open(page, { premium: false }, 200);
  await expectOpen(page);
});

test("admin senza flag premium (server 200): pulsante attivo", async ({ page }) => {
  await open(page, { premium: false, role: "admin" }, 200);
  await expectOpen(page);
});

test("Free o Dolphin (server 403): pulsante bloccato con invito a Premium", async ({ page }) => {
  await open(page, { premium: false }, 403);
  await expect(badge(page)).toBeVisible();
  await expect(locked(page)).toBeDisabled();
  await expect(page.getByRole("link", { name: "Sblocca Premium" })).toBeVisible();
  await expect(link(page)).toHaveCount(0);
});

test("errore del server: il link resta, decide la pagina di ripasso", async ({ page }) => {
  await open(page, { premium: false }, 500);
  await expectOpen(page);
});
