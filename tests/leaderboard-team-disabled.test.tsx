import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { clientComponent } from "./helpers/client-component";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const LABELS = {
  it: { global: "Globale", friends: "Amici" },
  en: { global: "Global", friends: "Friends" },
  fr: { global: "Mondial", friends: "Amis" },
  es: { global: "Global", friends: "Amigos" },
} as const;

for (const lang of ["it", "en", "fr", "es"] as const) {
  test(`leaderboard (${lang}): global and friends tabs only, no team request`, async () => {
    const requests: string[] = [];
    const Component = clientComponent("../../src/app/[lang]/leaderboard/leaderboard-client.tsx", {
      "next/link": { __esModule: true, default: ({ children, ...props }: any) => <a {...props}>{children}</a> },
      "@/lib/i18n": { getLabel: (label: Record<string, string>, l: string) => label[l] },
      "@/lib/auth": {
        getToken: () => "local-fixture",
        apiFetch: async (path: string) => {
          requests.push(path);
          return { ok: true, json: async () => (path.startsWith("/leaderboard") ? { items: [] } : []) };
        },
      },
    });
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => { renderer = create(<Component lang={lang} />); });
      const buttons = () => renderer.root.findAllByType("button");
      assert.deepEqual(buttons().map((b) => b.children.join("")), [LABELS[lang].global, LABELS[lang].friends]);
      await act(async () => { buttons()[1].props.onClick(); });
      await act(async () => { buttons()[0].props.onClick(); });
      assert.ok(requests.some((r) => r.includes("scope=friends")));
      assert.equal(requests.some((r) => r.includes("scope=team")), false);
      assert.equal(JSON.stringify(renderer.toJSON()).match(/Team|aziende|\/business|entreprises|empresas/), null);
    } finally {
      if (renderer) await act(async () => renderer.unmount());
    }
  });
}
