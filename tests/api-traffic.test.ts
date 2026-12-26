import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startVisibleInterval } from "../src/lib/visible-interval";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function fakeDocument() {
  const listeners = new Set<() => void>();
  return {
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: (_: string, fn: () => void) => { listeners.add(fn); },
    removeEventListener: (_: string, fn: () => void) => { listeners.delete(fn); },
    set(state: DocumentVisibilityState) { this.visibilityState = state; listeners.forEach((fn) => fn()); },
    listeners,
  };
}

test("scheda nascosta: nessuna richiesta; al ritorno una sola, subito", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const doc = fakeDocument();
  let calls = 0;
  const stop = startVisibleInterval(() => { calls += 1; }, 30000, doc as unknown as Document);
  t.mock.timers.tick(60000);
  assert.equal(calls, 2, "a scheda visibile resta il controllo ogni 30 s");
  doc.set("hidden");
  t.mock.timers.tick(3600_000);
  assert.equal(calls, 2, "un'ora nascosta: zero richieste");
  doc.set("visible");
  assert.equal(calls, 3);
  stop();
  t.mock.timers.tick(60000);
  doc.set("visible");
  assert.equal(calls, 3);
  assert.equal(doc.listeners.size, 0);
});

test("promozione e notifiche usano il controllo a scheda visibile", () => {
  assert.match(read("src/lib/promo-client.ts"), /startVisibleInterval\(\(\) => void load\(\), POLL_MS\)/);
  assert.match(read("src/components/push/NotificationBell.tsx"), /startVisibleInterval\(load, 30000\)/);
});

test("scheda di Natale: le offerte si rileggono solo se cambia la certificazione o lo stato della campagna", () => {
  const card = read("src/components/promo/ChristmasCertCard.tsx");
  assert.match(card, /\}, \[active, slug\]\);/);
  assert.doesNotMatch(card, /\[campaign, slug\]/);
});

test("copia del sito su vercel.app: rimanda al dominio, ma non /api ne' le anteprime", async () => {
  const config = (await import("../next.config.mjs")).default;
  const rules = await config.redirects!();
  assert.equal(rules.length, 1);
  const [rule] = rules as Array<{ source: string; destination: string; permanent: boolean; has: Array<{ type: string; value: string }> }>;
  assert.deepEqual(rule.has, [{ type: "host", value: "certifyquiz-next.vercel.app" }]);
  assert.equal(rule.destination, "https://www.certifyquiz.com/:path");
  assert.equal(rule.permanent, true);
  assert.match(rule.source, /\(\?!api\/\|_next\/\|/);
});

test("storico del profilo: nessuna rotta inesistente", () => {
  assert.doesNotMatch(read("src/app/[lang]/profile/profile-client.tsx"), /"\/api\/backend\/(user-history|quiz-results)"/);
});
