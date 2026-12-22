import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { NextRequest } from "next/server";
import { clientComponent, clientModule } from "./helpers/client-component";
import { middleware } from "../src/middleware";
import * as i18n from "../src/lib/i18n";
import { isSensitiveAnalyticsPath, sanitizeAnalyticsUrl } from "../src/lib/analytics-privacy";
import { metadata } from "../src/app/[lang]/reset-password/layout";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const ORIGIN = "https://www.certifyquiz.com";
const TOKEN = "fixture-token-0123456789";
const PATHS = { it: "/it/reset-password", en: "/reset-password", fr: "/fr/reset-password", es: "/es/reset-password" } as const;
type Lang = keyof typeof PATHS;

const TEXT: Record<Lang, Record<string, string>> = {
  it: { title: "Reimposta password", missing: "Token mancante. Usa il link ricevuto via email.", INVALID: "Link non valido.", USED: "Link già usato. Richiedi un nuovo reset.", EXPIRED: "Link scaduto. Richiedi un nuovo reset.", submit: "Aggiorna password", mismatch: "Le password non coincidono", weak: "Min 8 caratteri, lettere e numeri", done: "Password aggiornata! Ora puoi accedere.", refused: "Token non valido o scaduto", repeat: "Ripeti password", show: "Mostra password" },
  en: { title: "Reset password", missing: "Missing token. Use the link from your email.", INVALID: "Invalid link.", USED: "Link already used. Request a new reset.", EXPIRED: "Link expired. Request a new reset.", submit: "Update password", mismatch: "Passwords do not match", weak: "Min 8 chars, letters & numbers", done: "Password updated! You can log in now.", refused: "Invalid or expired token", repeat: "Repeat password", show: "Show password" },
  fr: { title: "Réinitialiser le mot de passe", missing: "Lien incomplet. Utilisez le lien reçu par e-mail.", INVALID: "Lien non valide.", USED: "Lien déjà utilisé. Demandez une nouvelle réinitialisation.", EXPIRED: "Lien expiré. Demandez une nouvelle réinitialisation.", submit: "Mettre à jour le mot de passe", mismatch: "Les mots de passe ne correspondent pas", weak: "8 caractères minimum, avec lettres et chiffres", done: "Mot de passe mis à jour ! Vous pouvez maintenant vous connecter.", refused: "Lien non valide ou expiré", repeat: "Répétez le mot de passe", show: "Afficher le mot de passe" },
  es: { title: "Restablecer contraseña", missing: "Enlace incompleto. Usa el enlace que recibiste por correo.", INVALID: "Enlace no válido.", USED: "Enlace ya utilizado. Solicita un nuevo restablecimiento.", EXPIRED: "Enlace caducado. Solicita un nuevo restablecimiento.", submit: "Actualizar contraseña", mismatch: "Las contraseñas no coinciden", weak: "Mínimo 8 caracteres, con letras y números", done: "¡Contraseña actualizada! Ya puedes iniciar sesión.", refused: "Enlace no válido o caducado", repeat: "Repite la contraseña", show: "Mostrar contraseña" },
};

function fakeWindow(href: string, stored: Record<string, string> = {}, storageBroken = false) {
  const store = new Map(Object.entries(stored));
  const state = { href, replaced: [] as unknown[] };
  const sessionStorage = {
    getItem: (k: string) => { if (storageBroken) throw new Error("blocked"); return store.get(k) ?? null; },
    setItem: (k: string, v: string) => { if (storageBroken) throw new Error("blocked"); store.set(k, v); },
    removeItem: (k: string) => { if (storageBroken) throw new Error("blocked"); store.delete(k); },
  };
  const window = {
    sessionStorage,
    location: { get href() { return state.href; } },
    history: {
      replaceState: (data: unknown, _title: string, url: string) => {
        state.replaced.push(data);
        state.href = new URL(url, state.href).toString();
      },
    },
  };
  return { window, state, store };
}

type Answer = { status: number; body: unknown } | "offline";

async function open(lang: Lang, { token = TOKEN as string | null, stored = {}, storageBroken = false, validate = { status: 200, body: { ok: true } } as Answer, submit = { status: 200, body: { ok: true } } as Answer } = {}) {
  const env = fakeWindow(`${ORIGIN}${PATHS[lang]}${token ? `?token=${token}` : ""}`, stored, storageBroken);
  const calls: { url: string; init: RequestInit }[] = [];
  const redirects: string[] = [];
  const timers: (() => void)[] = [];
  const recovery = clientModule("../../src/lib/password-recovery.ts", {}, { window: env.window });
  const Page = clientComponent(
    "../../src/app/[lang]/reset-password/page.tsx",
    {
      "next/navigation": {
        usePathname: () => new URL(env.state.href).pathname,
        useRouter: () => ({ replace: (to: string) => redirects.push(to) }),
        useSearchParams: () => new URL(env.state.href).searchParams,
      },
      "@/lib/i18n": i18n,
      "@/lib/auth": { backendUrl: (p: string) => `/api/backend${p}` },
      "@/lib/password-recovery": recovery,
      "lucide-react": { Eye: () => null, EyeOff: () => null },
    },
    {
      window: env.window,
      setTimeout: (fn: () => void) => timers.push(fn),
      clearTimeout: (id: number) => { timers[id - 1] = () => {}; },
      fetch: async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        const answer = init.method === "POST" ? submit : validate;
        if (answer === "offline") throw new Error("offline");
        return new Response(JSON.stringify(answer.body), { status: answer.status });
      },
    },
  );
  let renderer!: ReactTestRenderer;
  await act(async () => { renderer = create(<Page />); });
  const runTimers = async () => {
    await act(async () => { for (const fn of timers.splice(0)) fn(); });
    // Come il router di Next: l'URL cambiato si riflette al render successivo.
    await act(async () => { renderer.update(<Page />); });
  };
  const text = () => JSON.stringify(renderer.toJSON());
  const inputs = () => renderer.root.findAllByType("input");
  async function fill(first: string, second: string) {
    await act(async () => { inputs()[0].props.onChange({ target: { value: first } }); });
    await act(async () => { inputs()[1].props.onChange({ target: { value: second } }); });
    await act(async () => { await renderer.root.findByType("form").props.onSubmit({ preventDefault() {} }); });
  }
  return { ...env, calls, redirects, runTimers, text, inputs, fill, renderer: () => renderer };
}

test("middleware: /en/reset-password reindirizza a /reset-password conservando il token", () => {
  const res = middleware(new NextRequest(new URL(`/en/reset-password?token=${TOKEN}`, ORIGIN)));
  assert.equal(res.status, 301);
  const location = new URL(res.headers.get("location")!);
  assert.equal(location.pathname, "/reset-password");
  assert.equal(location.searchParams.get("token"), TOKEN);
});

test("middleware: le quattro pagine di reset non vengono reindirizzate e non inviano il referrer", () => {
  for (const [lang, path] of Object.entries(PATHS)) {
    const res = middleware(new NextRequest(new URL(`${path}?token=${TOKEN}`, ORIGIN)));
    assert.equal(res.headers.get("location"), null, path);
    assert.equal(res.headers.get("x-middleware-next"), "1", path);
    assert.equal(res.headers.get("referrer-policy"), "no-referrer", path);
    assert.equal(res.cookies.get("cq_lang")?.value, lang, path);
  }
});

test("middleware: le altre pagine di autenticazione restano come prima", () => {
  for (const path of ["/login", "/it/login", "/register", "/forgot-password", "/fr/forgot-password"]) {
    const res = middleware(new NextRequest(new URL(path, ORIGIN)));
    assert.equal(res.headers.get("location"), null, path);
    assert.equal(res.headers.get("referrer-policy"), null, path);
  }
});

test("la pagina radice esiste per l'inglese e non è indicizzabile né inviata come referrer", async () => {
  const root = await import("../src/app/reset-password/page");
  const rootLayout = await import("../src/app/reset-password/layout");
  assert.equal(typeof root.default, "function");
  assert.deepEqual(rootLayout.metadata, metadata);
  assert.deepEqual(metadata.robots, { index: false, follow: false });
  assert.equal(metadata.referrer, "no-referrer");
});

test("analytics: sulle pagine di reset non parte nulla e l'URL viene ripulito", () => {
  for (const path of Object.values(PATHS)) {
    assert.equal(isSensitiveAnalyticsPath(path), true, path);
    assert.equal(sanitizeAnalyticsUrl(`${ORIGIN}${path}?token=${TOKEN}`).includes(TOKEN), false);
  }
});

test("percorsi di recupero password riconosciuti, gli altri no", () => {
  const { isPasswordRecoveryPath } = clientModule("../../src/lib/password-recovery.ts", {});
  for (const p of ["/reset-password", "/forgot-password", "/it/reset-password", "/fr/forgot-password", "/es/reset-password/", "/en/reset-password"]) assert.equal(isPasswordRecoveryPath(p), true, p);
  for (const p of ["/", "/login", "/it/login", "/reset-password-guide", "/blog/reset-password", "/it/profile", "/auth/callback", undefined]) assert.equal(isPasswordRecoveryPath(p), false, String(p));
});

for (const lang of Object.keys(PATHS) as Lang[]) {
  test(`${lang}: il token valido apre il modulo e viene tolto dall'URL senza perderlo`, async () => {
    const page = await open(lang);
    await page.runTimers();
    assert.equal(page.state.href, `${ORIGIN}${PATHS[lang]}`);
    assert.deepEqual(page.state.replaced, [null]);
    assert.deepEqual([...page.store.values()], [TOKEN]);
    assert.equal(page.inputs().length, 2);
    for (const key of ["title", "submit", "repeat", "show"]) assert.ok(page.text().includes(TEXT[lang][key]), key);
    assert.equal(page.calls.length, 1, "una sola validazione");
    assert.equal(page.calls[0].url, `/api/backend/auth/reset-password/validate?token=${TOKEN}`);
  });

  test(`${lang}: token mancante`, async () => {
    const page = await open(lang, { token: null });
    assert.ok(page.text().includes(TEXT[lang].missing));
    assert.equal(page.calls.length, 0);
  });

  for (const code of ["INVALID", "USED", "EXPIRED"]) {
    test(`${lang}: token ${code} mostra il messaggio e non resta memorizzato`, async () => {
      const page = await open(lang, { validate: { status: 400, body: { ok: false, code } } });
      await page.runTimers();
      assert.ok(page.text().includes(TEXT[lang][code]), page.text());
      assert.equal(page.inputs().length, 0);
      assert.equal(page.store.size, 0);
    });
  }

  test(`${lang}: errori di compilazione, invio riuscito e ritorno al login`, async () => {
    const page = await open(lang);
    await page.runTimers();
    await page.fill("Valid-Passw0rd", "Different-Passw0rd");
    assert.ok(page.text().includes(TEXT[lang].mismatch));
    await page.fill("short", "short");
    assert.ok(page.text().includes(TEXT[lang].weak));
    await page.fill("Valid-Passw0rd", "Valid-Passw0rd");
    assert.ok(page.text().includes(TEXT[lang].done));
    const post = page.calls.at(-1)!;
    assert.equal(post.url, "/api/backend/auth/reset-password");
    assert.deepEqual(JSON.parse(String(post.init.body)), { token: TOKEN, newPassword: "Valid-Passw0rd" });
    assert.equal(page.store.size, 0);
    await page.runTimers();
    assert.deepEqual(page.redirects, [lang === "en" ? "/login" : `/${lang}/login`]);
  });

  test(`${lang}: rifiuto all'invio`, async () => {
    const page = await open(lang, { submit: { status: 400, body: { error: "x" } } });
    await page.runTimers();
    await page.fill("Valid-Passw0rd", "Valid-Passw0rd");
    assert.ok(page.text().includes(TEXT[lang].refused));
    assert.deepEqual(page.redirects, []);
  });

  if (lang !== "it") {
    test(`${lang}: nessun testo italiano nella pagina`, async () => {
      const pages = [await open(lang), await open(lang, { token: null }), await open(lang, { validate: { status: 400, body: { code: "USED" } } })];
      for (const page of pages) {
        const shown = page.text();
        for (const italian of Object.values(TEXT.it)) assert.equal(shown.includes(italian), false, italian);
      }
    });
  }
}

test("dopo una ricarica o un cambio lingua il token viene ripreso dalla scheda", async () => {
  const page = await open("fr", { token: null, stored: { cq_password_reset_token: TOKEN } });
  assert.equal(page.inputs().length, 2);
  assert.equal(page.calls[0].url, `/api/backend/auth/reset-password/validate?token=${TOKEN}`);
});

test("un link nuovo sostituisce il token memorizzato", async () => {
  const page = await open("en", { token: "newer-token", stored: { cq_password_reset_token: TOKEN } });
  await page.runTimers();
  assert.deepEqual([...page.store.values()], ["newer-token"]);
  assert.equal(page.calls.at(-1)!.url.endsWith("token=newer-token"), true);
});

test("errore di rete o del server: il token resta disponibile per riprovare", async () => {
  for (const validate of ["offline", { status: 503, body: {} }] as Answer[]) {
    const page = await open("es", { validate });
    await page.runTimers();
    assert.deepEqual([...page.store.values()], [TOKEN]);
  }
});

test("storage non disponibile: la pagina funziona e l'URL resta invariato", async () => {
  const page = await open("it", { storageBroken: true });
  await page.runTimers();
  assert.equal(page.state.href, `${ORIGIN}${PATHS.it}?token=${TOKEN}`);
  assert.equal(page.inputs().length, 2);
});

// Sessione scaduta: le due protezioni, provate senza dipendere dall'ordine delle richieste di una pagina vera.
const GUARDED: [string, boolean][] = [["/it/quiz-home", false], ["/profile", false], ["/it/reset-password", true], ["/reset-password", true], ["/fr/forgot-password", true], ["/forgot-password", true]];
const noSessionBoundary = { authGeneration: () => "g", assertAuthGeneration() {}, isExplicitlyLoggedOut: () => false, acceptExplicitLogin() {}, markSessionExpired() {}, onAuthBoundaryChange: () => () => {} };

test("AuthProvider: con sessione scaduta porta al login, tranne dalle pagine di recupero", async () => {
  for (const [path, stays] of GUARDED) {
    const redirects: string[] = [];
    const window = { location: { pathname: path, search: "" } };
    const { AuthProvider } = clientModule(
      "../../src/components/auth/AuthProvider.tsx",
      {
        "next/navigation": { usePathname: () => path, useRouter: () => ({ replace: (to: string) => redirects.push(to) }) },
        "@/lib/apiClient": { authMe: async () => { throw Object.assign(new Error("unauthorized"), { status: 401 }); } },
        "@/lib/flags": { isPremiumLocked: () => false },
        "@/lib/password-recovery": clientModule("../../src/lib/password-recovery.ts", {}, { window }),
        "@/lib/auth-session": noSessionBoundary,
        "@/lib/auth": { getToken: () => "expired", getUser: () => null, setUser() {}, clearToken() {}, onTokenChange: () => () => {}, onUserChange: () => () => {} },
      },
      { window, queueMicrotask },
    );
    await act(async () => { create(<AuthProvider><span /></AuthProvider>); });
    assert.equal(redirects.length, stays ? 0 : 1, path);
    if (!stays) assert.ok(redirects[0].includes("/login?"), redirects[0]);
  }
});

test("apiFetch: con sessione scaduta porta al login, tranne dalle pagine di recupero", async () => {
  for (const [path, stays] of GUARDED) {
    let navigated: string | null = null;
    const location = { pathname: path, get href() { return path; }, set href(to: string) { navigated = to; } };
    const store = new Map([["cq:access", "expired"]]);
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
    const window = { location, dispatchEvent: () => true, sessionStorage: storage };
    const { apiFetch } = clientModule(
      "../../src/lib/auth.ts",
      {
        "./quiz-storage": { clearAllProgressForUser() {} },
        "./save-exam-outbox": { clearAwaitingIdentity() {} },
        "./password-recovery": clientModule("../../src/lib/password-recovery.ts", {}, { window }),
        "./auth-session": noSessionBoundary,
      },
      { window, location, localStorage: storage, sessionStorage: storage, CustomEvent: class { constructor(public type: string) {} }, FormData, fetch: async () => new Response("{}", { status: 401 }) },
    );
    await apiFetch("/push/inbox");
    assert.equal(navigated === null, stays, path + " -> " + navigated);
    assert.equal(store.has("cq:access"), false, "la sessione scaduta viene comunque rimossa");
  }
});
