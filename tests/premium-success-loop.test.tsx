import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { renderToString } from "react-dom/server";
import { clientModule } from "./helpers/client-component";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const STOP = 60; // oltre questa soglia il finto server non risponde piu': un ciclo non blocca il test
const PAGES = { en: "../../src/app/premium/success/page.tsx", it: "../../src/app/[lang]/premium/success/page.tsx" };
// Attese vere del prodotto, 200 volte piu' veloci.
const fast = (f: () => void, ms = 0) => setTimeout(f, ms / 200);

/** premiumFrom: numero della richiesta da cui il server risponde "Premium" (la conferma di Stripe e' arrivata). */
async function open(lang: "en" | "it", premiumFrom: number, cachedPremium = false) {
  let calls = 0;
  const user = (premium: boolean) => ({ id: 1, email: "fixture@example.invalid", username: "fixture", role: "user", premium });
  const auth = clientModule("../../src/components/auth/AuthProvider.tsx", {
    "next/navigation": { useRouter: () => ({ replace() {} }), usePathname: () => "/it/premium/success" },
    "@/lib/apiClient": { authMe: () => { calls++; return calls > STOP ? new Promise(() => {}) : Promise.resolve({ user: user(calls >= premiumFrom) }); } },
    "@/lib/flags": { isPremiumLocked: () => false },
    "@/lib/password-recovery": { isPasswordRecoveryPath: () => false },
    "@/lib/auth-session": { markSessionExpired() {}, authGeneration: () => 1, assertAuthGeneration() {}, isExplicitlyLoggedOut: () => false, onAuthBoundaryChange: () => () => {} },
    "@/lib/auth": { getToken: () => "local-fixture", getUser: () => user(cachedPremium), setUser() {}, clearToken() {}, onTokenChange: () => () => {}, onUserChange: () => () => {} },
  }, { queueMicrotask });
  const hook = clientModule("../../src/hooks/usePremiumSync.ts", { "@/components/auth/AuthProvider": auth }, { setTimeout: fast });
  const Page = clientModule(PAGES[lang], {
    "@/components/auth/AuthProvider": auth, "@/hooks/usePremiumSync": hook,
    "next/navigation": { useParams: () => ({ lang }), useSearchParams: () => new URLSearchParams("plan=premium_monthly") },
    "next/link": { __esModule: true, default: (p: any) => <a href={p.href}>{p.children}</a> },
  }).default;
  // Primo disegno, come sul server e all'aggancio nel browser.
  const first = renderToString(<auth.AuthProvider><Page /></auth.AuthProvider>);
  let view!: ReactTestRenderer;
  await act(async () => { view = create(<auth.AuthProvider><Page /></auth.AuthProvider>); });
  // Passi brevi: dentro un solo act() React applicherebbe gli aggiornamenti soltanto alla fine.
  for (let i = 0; i < 140; i++) await act(async () => { await new Promise((r) => setTimeout(r, 5)); });
  const text = JSON.stringify(view.toJSON());
  await act(async () => { view.unmount(); });
  return { calls, text, first };
}

for (const lang of ["en", "it"] as const) {
  test(`conferma Premium (${lang}): attivazione immediata, poche richieste`, async () => {
    const r = await open(lang, 1);
    assert.match(r.text, /✅/); assert.ok(r.calls <= 2, `richieste: ${r.calls}`);
  });
  test(`conferma Premium (${lang}): Stripe in ritardo, si attiva senza ricaricare e poi smette`, async () => {
    const r = await open(lang, 4);
    assert.match(r.text, /✅/); assert.equal(r.calls, 4);
  });
  test(`conferma Premium (${lang}): conferma mai arrivata, tentativi limitati e nessun falso "sincronizzato"`, async () => {
    const r = await open(lang, Infinity);
    assert.doesNotMatch(r.text, /✅/); assert.match(r.text, /Reload this page|Ricarica la pagina/); assert.ok(r.calls <= 8, `richieste: ${r.calls}`);
  });
  test(`conferma Premium (${lang}): pagina ricaricata da un account gia' Premium`, async () => {
    const r = await open(lang, 1, true);
    assert.match(r.text, /✅/); assert.equal(r.calls, 1);
    assert.doesNotMatch(r.first, /✅/, "il primo disegno deve coincidere con quello del server");
  });
}
