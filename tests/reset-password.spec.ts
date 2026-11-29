import { test, expect, type Page } from "@playwright/test";

// Recupero password nel browser: quattro lingue, redirect, stati del link e riservatezza del token.
// Backend, analytics e assistente sono simulati; nessuna richiesta lascia la macchina di test.
const TOKEN = "e2e-reset-token-0f9c2b7a";
const ANALYTICS = "https://analytics.invalid/collect";

const LANGS = [
  { lang: "it", link: "/it/reset-password", final: "/it/reset-password", login: "/it/login", title: "Reimposta password", repeat: "Ripeti password", submit: "Aggiorna password", done: "Password aggiornata! Ora puoi accedere.", missing: "Token mancante. Usa il link ricevuto via email.", INVALID: "Link non valido.", USED: "Link già usato. Richiedi un nuovo reset.", EXPIRED: "Link scaduto. Richiedi un nuovo reset.", chat: "Apri assistente CertifyQuiz", placeholder: "Scrivi un messaggio…" },
  // Il link inglese inviato via email ha il prefisso /en: arriva a /reset-password.
  { lang: "en", link: "/en/reset-password", final: "/reset-password", login: "/login", title: "Reset password", repeat: "Repeat password", submit: "Update password", done: "Password updated! You can log in now.", missing: "Missing token. Use the link from your email.", INVALID: "Invalid link.", USED: "Link already used. Request a new reset.", EXPIRED: "Link expired. Request a new reset.", chat: "Open CertifyQuiz assistant", placeholder: "Type a message…" },
  { lang: "fr", link: "/fr/reset-password", final: "/fr/reset-password", login: "/fr/login", title: "Réinitialiser le mot de passe", repeat: "Répétez le mot de passe", submit: "Mettre à jour le mot de passe", done: "Mot de passe mis à jour ! Vous pouvez maintenant vous connecter.", missing: "Lien incomplet. Utilisez le lien reçu par e-mail.", INVALID: "Lien non valide.", USED: "Lien déjà utilisé. Demandez une nouvelle réinitialisation.", EXPIRED: "Lien expiré. Demandez une nouvelle réinitialisation.", chat: "Ouvrir l'assistant CertifyQuiz", placeholder: "Écrivez un message…" },
  { lang: "es", link: "/es/reset-password", final: "/es/reset-password", login: "/es/login", title: "Restablecer contraseña", repeat: "Repite la contraseña", submit: "Actualizar contraseña", done: "¡Contraseña actualizada! Ya puedes iniciar sesión.", missing: "Enlace incompleto. Usa el enlace que recibiste por correo.", INVALID: "Enlace no válido.", USED: "Enlace ya utilizado. Solicita un nuevo restablecimiento.", EXPIRED: "Enlace caducado. Solicita un nuevo restablecimiento.", chat: "Abrir asistente CertifyQuiz", placeholder: "Escribe un mensaje…" },
] as const;

type Seen = { url: string; headers: string; body: string };

async function setup(page: Page, { code, consent = false, staleSession = false }: { code?: string; consent?: boolean; staleSession?: boolean } = {}) {
  const origin = new URL(test.info().project.use.baseURL!).origin;
  // In locale i redirect del middleware usano "localhost": e' la stessa applicazione.
  const own = new Set([origin, origin.replace("127.0.0.1", "localhost")]);
  const isOwn = (url: string) => own.has(new URL(url).origin);
  const seen: Seen[] = [];
  const validated: string[] = [];
  const submitted: unknown[] = [];
  const chat: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", async (r) => {
    seen.push({ url: r.url(), headers: JSON.stringify(await r.allHeaders().catch(() => r.headers())), body: r.postData() ?? "" });
  });

  // Tutto cio' che non e' l'applicazione sotto test viene simulato o bloccato.
  await page.route((url) => !own.has(url.origin), async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "www.googletagmanager.com") {
      // Analytics finto che, come uno reale, registra l'indirizzo a ogni cambio di cronologia.
      return route.fulfill({
        contentType: "application/javascript",
        body: `(() => { const send = () => navigator.sendBeacon(${JSON.stringify(ANALYTICS)}, location.href + " " + document.referrer);
          for (const m of ["pushState", "replaceState"]) { const o = history[m].bind(history); history[m] = (...a) => { o(...a); send(); }; }
          addEventListener("popstate", send); send(); })();`,
      });
    }
    return route.abort();
  });
  await page.route("**/api/backend/**", async (route) => {
    const url = new URL(route.request().url());
    const json = (status: number, body: unknown) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/auth/reset-password/validate")) {
      validated.push(url.searchParams.get("token") ?? "");
      return code ? json(400, { ok: false, code }) : json(200, { ok: true });
    }
    if (url.pathname.endsWith("/auth/reset-password")) {
      submitted.push(route.request().postDataJSON());
      return json(200, { ok: true });
    }
    if (url.pathname.includes("/auth/") || url.pathname.includes("/push/") || url.pathname.includes("/user/")) return json(401, { error: "UNAUTHORIZED" });
    return json(200, {});
  });
  await page.route("**/api/chatbot", async (route) => {
    chat.push(route.request().postData() ?? "");
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply: "ok" }) });
  });

  await page.addInitScript(({ consent, staleSession }) => {
    if (sessionStorage.getItem("__seeded")) return;
    sessionStorage.setItem("__seeded", "1");
    localStorage.setItem("cq_cookie_consent", JSON.stringify({ accepted: consent }));
    localStorage.setItem("lang_banner_dismissed", "1");
    if (staleSession) {
      localStorage.setItem("cq:access", "expired-access-token");
      localStorage.setItem("cq_user", JSON.stringify({ id: 990001, email: "stale@example.test", username: "stale" }));
    }
  }, { consent, staleSession });

  const external = () => seen.filter((r) => !isOwn(r.url));
  const carries = (r: Seen) => `${r.url} ${r.headers} ${r.body}`.includes(TOKEN);
  return { isOwn, seen, validated, submitted, chat, errors, external, carries };
}

const path = (page: Page) => new URL(page.url()).pathname;
// Solo il modulo di reset: il footer ha un proprio modulo (newsletter).
const fieldsOf = (page: Page) => page.locator("main form input");
const tokenGone = (page: Page) => expect.poll(() => page.url().includes(TOKEN)).toBe(false);

for (const t of LANGS) {
  test.describe(t.lang, () => {
    test("il link dell'email apre il modulo, conserva il token e completa il reset", async ({ page }) => {
      const env = await setup(page);
      const response = await page.goto(`${t.link}?token=${TOKEN}`);
      expect(response!.status()).toBe(200);
      await expect(page.getByRole("heading", { name: t.title })).toBeVisible();
      await expect(page.getByText(t.repeat, { exact: true })).toBeVisible();
      expect(path(page)).toBe(t.final);
      await tokenGone(page);
      // Con i metadata in streaming Next puo' ripetere i tag: contano i valori.
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
      await expect(page.locator('meta[name="referrer"]').first()).toHaveAttribute("content", "no-referrer");
      expect(response!.headers()["referrer-policy"]).toBe("no-referrer");

      await page.reload();
      const fields = fieldsOf(page);
      await expect(fields).toHaveCount(2);
      expect(env.validated.length).toBeGreaterThan(1);
      expect(new Set(env.validated)).toEqual(new Set([TOKEN]));

      await fields.nth(0).fill("Synthetic-Passw0rd");
      await fields.nth(1).fill("Synthetic-Passw0rd");
      await page.getByRole("button", { name: t.submit }).click();
      await expect(page.getByText(t.done)).toBeVisible();
      expect(env.submitted).toEqual([{ token: TOKEN, newPassword: "Synthetic-Passw0rd" }]);
      await expect.poll(() => path(page)).toBe(t.login);
      expect(await page.evaluate(() => sessionStorage.getItem("cq_password_reset_token"))).toBeNull();
      expect(env.errors).toEqual([]);
    });

    test("link senza token", async ({ page }) => {
      const env = await setup(page);
      expect((await page.goto(t.link))!.status()).toBe(200);
      await expect(page.getByText(t.missing)).toBeVisible();
      expect(path(page)).toBe(t.final);
      expect(env.validated).toEqual([]);
    });

    for (const code of ["INVALID", "USED", "EXPIRED"] as const) {
      test(`link ${code}`, async ({ page }) => {
        await setup(page, { code });
        await page.goto(`${t.link}?token=${TOKEN}`);
        await expect(page.getByText(t[code])).toBeVisible();
        await expect(fieldsOf(page)).toHaveCount(0);
        await tokenGone(page);
      });
    }

    test("una sessione scaduta non porta al login", async ({ page }) => {
      const env = await setup(page, { staleSession: true });
      await page.goto(`${t.link}?token=${TOKEN}`);
      await expect(fieldsOf(page)).toHaveCount(2);
      // La sessione viene verificata e rifiutata: si attende che l'app abbia reagito.
      await expect.poll(() => env.seen.some((r) => r.url.includes("/api/backend/auth/refresh"))).toBe(true);
      await page.waitForTimeout(2500);
      expect(path(page)).toBe(t.final);
      await expect(fieldsOf(page)).toHaveCount(2);
    });

    test("il token non raggiunge analytics, assistente o altri servizi", async ({ page }) => {
      const env = await setup(page, { consent: true });
      await page.goto(`${t.link}?token=${TOKEN}`);
      await expect(fieldsOf(page)).toHaveCount(2);
      await tokenGone(page);
      await page.waitForTimeout(1500);
      expect(env.external().filter((r) => /googletagmanager|google-analytics|facebook/.test(r.url))).toEqual([]);

      await page.getByRole("button", { name: t.chat }).click();
      await page.getByPlaceholder(t.placeholder).fill("help");
      await page.getByPlaceholder(t.placeholder).press("Enter");
      await expect.poll(() => env.chat.length).toBe(1);
      expect(env.chat[0]).not.toContain(TOKEN);
      await page.getByRole("button", { name: /CertifyQuiz|assist/i }).last().click().catch(() => undefined);

      // Navigazione interna verso una pagina con analytics e ritorno con "indietro".
      await page.locator(`header a[href="${t.lang === "en" ? "/" : `/${t.lang}`}"]:visible`).first().click();
      await expect.poll(() => env.external().some((r) => r.url.startsWith(ANALYTICS))).toBe(true);
      await page.goBack();
      await expect.poll(() => path(page)).toBe(t.final);
      await page.waitForTimeout(1000);
      expect(page.url()).not.toContain(TOKEN);

      expect(env.external().filter(env.carries).map((r) => r.url)).toEqual([]);
      // Verso l'applicazione stessa il token compare solo dove serve.
      const own = env.seen.filter((r) => env.isOwn(r.url) && env.carries(r)).map((r) => new URL(r.url).pathname);
      const allowed = new Set([t.link, t.final, "/api/backend/auth/reset-password/validate", "/api/backend/auth/reset-password"]);
      expect(own.filter((p) => !allowed.has(p))).toEqual([]);
    });
  });
}

test("/reset-password risponde senza prefisso e /en/reset-password conserva la query nel redirect", async ({ request }) => {
  const direct = await request.get(`/reset-password?token=${TOKEN}`, { maxRedirects: 0 });
  expect(direct.status()).toBe(200);
  const prefixed = await request.get(`/en/reset-password?token=${TOKEN}`, { maxRedirects: 0 });
  expect(prefixed.status()).toBe(301);
  const location = new URL(prefixed.headers()["location"], "http://placeholder.invalid");
  expect(location.pathname).toBe("/reset-password");
  expect(location.searchParams.get("token")).toBe(TOKEN);
});

const languageSelector = (page: Page) => page.locator('select[aria-label="Language"]:visible').first();

for (const next of [LANGS[0], LANGS[2], LANGS[3]]) {
  test(`dal link inglese, cambiando lingua in ${next.lang} il token resta disponibile`, async ({ page }) => {
    const env = await setup(page);
    await page.goto(`/en/reset-password?token=${TOKEN}`);
    await expect(fieldsOf(page)).toHaveCount(2);
    await tokenGone(page);
    await languageSelector(page).selectOption(next.lang);
    await expect.poll(() => path(page)).toBe(next.final);
    await expect(page.getByRole("heading", { name: next.title })).toBeVisible();
    await expect(fieldsOf(page)).toHaveCount(2);
    expect(page.url()).not.toContain(TOKEN);
    expect(new Set(env.validated)).toEqual(new Set([TOKEN]));
  });
}

// Da una pagina con prefisso il selettore dell'header oggi passa da un redirect del middleware
// (comportamento precedente, non modificato qui): il modulo deve comunque restare utilizzabile.
test("cambio lingua da una pagina con prefisso: il token resta disponibile", async ({ page, baseURL }) => {
  const env = await setup(page);
  // Stesso nome host usato dai redirect locali, come avviene sul sito pubblico.
  await page.goto(`${baseURL!.replace("127.0.0.1", "localhost")}/it/reset-password?token=${TOKEN}`);
  await expect(fieldsOf(page)).toHaveCount(2);
  await tokenGone(page);
  await languageSelector(page).selectOption("fr");
  await page.waitForTimeout(3000); // redirect del middleware ed eventuale nuovo montaggio
  await expect(fieldsOf(page)).toHaveCount(2);
  expect(path(page)).toMatch(/\/reset-password$/);
  expect(page.url()).not.toContain(TOKEN);
  expect(new Set(env.validated)).toEqual(new Set([TOKEN]));
});

test("le altre pagine continuano a chiedere l'accesso quando la sessione è scaduta", async ({ page }) => {
  const env = await setup(page, { staleSession: true });
  await page.goto("/it/quiz-home");
  await expect.poll(() => path(page), { timeout: 30000 }).toBe("/it/login");
  expect(env.errors).toEqual([]);
});
