import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";

const headers = (path: string) => middleware(new NextRequest(`https://www.certifyquiz.com${path}`)).headers;

test("/business è la landing pubblica per le aziende: nessun noindex dal middleware", () => {
  for (const path of ["/business", "/business/", "/business?utm_source=x"]) assert.equal(headers(path).get("x-robots-tag"), null, path);
});

test("le aree private Business restano escluse e non trasmettono il referrer", () => {
  for (const path of ["/business/configure", "/business/dashboard", "/business/result", "/business/invite", "/business/verify-email", "/it/business", "/fr/business", "/es/business", "/en/business", "/it/business/invite"]) {
    assert.match(headers(path).get("x-robots-tag") || "", /noindex/, path);
    assert.equal(headers(path).get("referrer-policy"), "no-referrer", path);
  }
  assert.equal(headers("/business").get("referrer-policy"), "no-referrer", "invariato");
});
