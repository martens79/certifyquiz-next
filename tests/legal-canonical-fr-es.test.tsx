import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { ConsentProvider, useConsent } from "../src/components/analytics/ConsentProvider";
import CookiePreferences from "../src/components/legal/CookiePreferences";
import { legalPath } from "../src/lib/i18n";
import { withdrawalTermsAnchor } from "../src/lib/legal/purchase-withdrawal-notice";
import { resolveLegacyRedirect } from "../src/lib/legacyRedirects";
import { withdrawalTermsHref } from "../src/lib/withdrawal-consent";

const PAGES = {
  fr: { privacy: "/fr/privacy", terms: "/fr/terms", cookies: "/fr/cookie" },
  es: { privacy: "/es/privacy", terms: "/es/terms", cookies: "/es/cookie" },
} as const;
const RETIRED = { "/fr/conditions": "/fr/terms", "/es/terminos": "/es/terms", "/fr/confidentialite": "/fr/privacy", "/es/privacidad": "/es/privacy", "/fr/cookies": "/fr/cookie", "/es/cookies": "/es/cookie" };

test("FR/ES: footer, checkout, avviso di recesso e sitemap portano alla stessa pagina", () => {
  const sitemap = readFileSync("src/app/sitemap.ts", "utf8");
  for (const lang of ["fr", "es"] as const) {
    for (const key of ["privacy", "terms", "cookies"] as const) assert.equal(legalPath(lang, key), PAGES[lang][key]);
    assert.equal(withdrawalTermsHref(lang).split("#")[0], PAGES[lang].terms);
    assert.equal(withdrawalTermsAnchor(lang).split("#")[0], PAGES[lang].terms);
    assert.match(sitemap, new RegExp(`${lang}: \\["privacy", "terms", "cookie"\\]`));
  }
});

test("FR/ES: gli indirizzi ritirati fanno un solo salto e le pagine valide nessuno", () => {
  for (const [from, to] of Object.entries(RETIRED)) {
    assert.equal(resolveLegacyRedirect(from), to);
    assert.equal(resolveLegacyRedirect(to), null, `catena da ${from}`);
  }
});

test("la data di aggiornamento legale non e' mai la data di oggi calcolata", () => {
  for (const p of ["terms", "privacy", "cookie"]) assert.doesNotMatch(readFileSync(`src/app/[lang]/${p}/page.tsx`, "utf8"), /new Date\(\)/, p);
});

test("il consenso si puo' riaprire: subito rifiuto salvato, poi nuova scelta", () => {
  const store = new Map<string, string>([["cq_cookie_consent", JSON.stringify({ accepted: true, ts: 1 })]]);
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  const calls: unknown[][] = [];
  const g = globalThis as Record<string, unknown>;
  const before = { window: g.window, localStorage: g.localStorage, sessionStorage: g.sessionStorage };
  Object.assign(g, { localStorage: storage, sessionStorage: storage, window: { gtag: (...a: unknown[]) => void calls.push(a), localStorage: storage, sessionStorage: storage, dispatchEvent: () => true } });
  try {
    let status = ""; let choose: (v: boolean) => void = () => {};
    const Probe = () => { const c = useConsent(); status = c.status; choose = c.setConsent; return null; };
    let r!: TestRenderer.ReactTestRenderer;
    act(() => { r = TestRenderer.create(<ConsentProvider><Probe /><CookiePreferences lang="fr" /></ConsentProvider>); });
    assert.equal(status, "granted");
    const button = () => r.root.findByType("button");
    assert.equal(button().props.disabled, false);
    act(() => button().props.onClick());
    assert.equal(status, "unknown", "il banner ricompare");
    assert.equal(JSON.parse(store.get("cq_cookie_consent")!).accepted, false, "se l'utente ignora il banner vale il rifiuto");
    assert.equal((calls.at(-1)![2] as { analytics_storage: string }).analytics_storage, "denied");
    act(() => choose(true));
    assert.equal(status, "granted");
    act(() => r.unmount());
  } finally { Object.assign(g, before); }
});
