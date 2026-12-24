import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create } from "react-test-renderer";
import { clientModule } from "./helpers/client-component";
import * as standardLib from "../src/lib/eipass-standard";
import { EIPASS_STANDARD_LANDING_PATH } from "../src/lib/eipass-standard";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const events: Array<{ name: string; params: Record<string, unknown> }> = [];
const mod = clientModule("../../src/components/certification/EipassStandardComingSoon.tsx", {
  "next/link": { __esModule: true, default: (p: { href: string; children: React.ReactNode } & Record<string, unknown>) => React.createElement("a", p, p.children) },
  "@/lib/analytics": { trackEvent: (name: string, params: Record<string, unknown>) => events.push({ name, params }) },
  "@/lib/eipass-standard": standardLib,
});

const links = (node: ReturnType<typeof create>["root"]) => node.findAllByType("a");
const text = (renderer: ReturnType<typeof create>) => JSON.stringify(renderer.toJSON());

test("the yellow status panel no longer exists", () => {
  assert.equal((mod as Record<string, unknown>).EipassStandardComingSoonPanel, undefined);
});

test("User-landing pointer: a plain link to the Standard landing, no status pill, emits its own event", async () => {
  events.length = 0;
  let r!: ReturnType<typeof create>;
  await act(async () => { r = create(React.createElement(mod.EipassStandardPointer)); });
  assert.match(text(r), /percorso distinto da EIPASS 7 Moduli User/);
  assert.doesNotMatch(text(r), /Moduli disponibili|In preparazione|solo la pagina informativa|amber-100/);
  const a = links(r.root);
  assert.deepEqual(a.map((x) => x.props.href), [EIPASS_STANDARD_LANDING_PATH]);
  await act(async () => { a[0].props.onClick(); });
  assert.deepEqual(JSON.parse(JSON.stringify(events)), [{ name: "eipass_standard_link_click", params: { link_target: "standard_coming_soon", source_page: "eipass_user_landing" } }]);
});
