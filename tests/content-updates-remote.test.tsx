import test from "node:test";
import assert from "node:assert/strict";
import Module from "node:module";

// "server-only" non esiste fuori dal bundler di Next.
const load = (Module as any)._load;
(Module as any)._load = function (request: string, ...rest: any[]) {
  return request === "server-only" ? {} : load.call(this, request, ...rest);
};

test("senza CONTENT_UPDATES_REMOTE=1 non parte nessuna richiesta", async () => {
  const { getContentUpdates } = await import("../src/lib/server/content-updates");
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => { calls += 1; return new Response("{}", { status: 404 }); }) as typeof fetch;
  try {
    delete process.env.CONTENT_UPDATES_REMOTE;
    await getContentUpdates();
    assert.equal(calls, 0);
    process.env.CONTENT_UPDATES_REMOTE = "1";
    await getContentUpdates();
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
    delete process.env.CONTENT_UPDATES_REMOTE;
  }
});
