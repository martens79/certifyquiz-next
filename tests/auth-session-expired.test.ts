import test from "node:test";
import assert from "node:assert/strict";
import { acceptExplicitLogin, authGeneration, beginExplicitLogout, isSessionExpired, markSessionExpired } from "../src/lib/auth-session";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});

test("la sessione scaduta resta segnata fino a un nuovo accesso o a un logout esplicito", () => {
  assert.equal(isSessionExpired(), false);
  markSessionExpired();
  assert.equal(isSessionExpired(), true);
  acceptExplicitLogin(authGeneration());
  assert.equal(isSessionExpired(), false);
  markSessionExpired();
  beginExplicitLogout();
  assert.equal(isSessionExpired(), false);
});
