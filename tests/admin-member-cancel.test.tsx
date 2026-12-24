import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { clientComponent } from "./helpers/client-component";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
for (const confirmed of [false, true]) {
    test(`member removal never revokes Premium: confirmed=${confirmed}`, async () => {
      const requests: { url: string; method: string }[] = [];
      const prompts: string[] = [];
      const organization = { id: 7, name: "Test group", created_at: "2026-11-05", seats: 5 };
      const member = { id: 42, username: "Test member", email: "fixture@example.invalid", premium: 1, is_org_admin: 0 };
      const Component = clientComponent("../../src/app/admin/organizations/AdminOrganizationsClient.tsx", {
        "@/components/auth/AuthProvider": { useAuth: () => ({ token: "local-fixture" }) },
        "@/lib/download-csv": { downloadCsv: () => {} },
      }, {
        window: { confirm: (message: string) => { prompts.push(message); return confirmed; } },
        fetch: async (url: string, init: RequestInit = {}) => {
          requests.push({ url, method: init.method || "GET" });
          return { ok: true, json: async () => url.endsWith("/organizations")
            ? { organizations: [organization] }
            : { organization, members: [member] } };
        },
      });
      let renderer!: ReactTestRenderer;
      try {
        await act(async () => { renderer = create(<Component />); });
        await act(async () => { renderer.root.findAllByType("button").find(b => b.children.join("") === "Gestisci →")!.props.onClick(); });
        const before = JSON.stringify(renderer.toJSON());
        requests.length = 0;
        const labels = renderer.root.findAllByType("button").map(b => b.children.join(""));
        assert.equal(labels.some(l => /revoca|mantieni Premium/i.test(l)), false);
        const label = "Rimuovi dall’azienda";
        await act(async () => { await renderer.root.findAllByType("button").find(b => b.children.join("") === label)!.props.onClick(); });
        assert.equal(prompts.length, 1);
        if (!confirmed) {
          assert.deepEqual(requests, []);
          assert.equal(JSON.stringify(renderer.toJSON()), before);
          assert.equal(member.premium, 1);
        } else {
          assert.deepEqual(requests[0], {
            url: "/api/backend/admin/organizations/7/members/42?revokePremium=false",
            method: "DELETE",
          });
          assert.equal(requests.filter(r => r.method === "DELETE").length, 1);
          assert.equal(requests.length, 3);
        }
      } finally {
        if (renderer) await act(async () => renderer.unmount());
      }
    });
}

test("adding a member sends grant_premium=false and offers no Premium toggle", async () => {
  const bodies: unknown[] = [];
  const organization = { id: 7, name: "Test group", created_at: "2026-11-05", seats: 5 };
  const Component = clientComponent("../../src/app/admin/organizations/AdminOrganizationsClient.tsx", {
    "@/components/auth/AuthProvider": { useAuth: () => ({ token: "local-fixture" }) },
    "@/lib/download-csv": { downloadCsv: () => {} },
  }, {
    window: { confirm: () => true },
    fetch: async (url: string, init: RequestInit = {}) => {
      if (init.method === "POST") bodies.push(JSON.parse(String(init.body)));
      return { ok: true, json: async () => url.endsWith("/organizations") ? { organizations: [organization] } : { ok: true, organization, members: [] } };
    },
  });
  let renderer!: ReactTestRenderer;
  try {
    await act(async () => { renderer = create(<Component />); });
    await act(async () => { renderer.root.findAllByType("button").find(b => b.children.join("") === "Gestisci →")!.props.onClick(); });
    assert.equal(renderer.root.findAllByType("input").filter(i => i.props.type === "checkbox").length, 1);
    const email = renderer.root.findAllByType("input").find(i => i.props.placeholder === "Email utente già registrato sul sito")!;
    await act(async () => { email.props.onChange({ target: { value: "fixture@example.invalid" } }); });
    await act(async () => { await renderer.root.findAllByType("button").find(b => b.children.join("") === "Aggiungi membro")!.props.onClick(); });
    assert.deepEqual(bodies, [{ email: "fixture@example.invalid", is_org_admin: false, grant_premium: false }]);
  } finally {
    if (renderer) await act(async () => renderer.unmount());
  }
});
