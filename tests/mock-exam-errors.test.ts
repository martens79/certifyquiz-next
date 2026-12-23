import assert from "node:assert/strict";
import test from "node:test";

import { getMockExamLoadError, rethrowMockExamLoadError } from "../src/lib/mock-exam-errors";

const backendError = {
  detail: { code: "CEH_BLUEPRINT_POOL_TOO_SMALL" },
};

test("CEH blueprint pool error is neutral and localized in IT/EN/FR/ES", () => {
  const messages = (["it", "en", "fr", "es"] as const).map((locale) =>
    getMockExamLoadError(backendError, locale),
  );

  assert.ok(messages.every(Boolean));
  assert.equal(new Set(messages).size, 4);
  for (const message of messages) {
    assert.doesNotMatch(
      message ?? "",
      /blueprint_domain|required[:=]|available[:=]|topic 78|pool too small/i,
    );
  }
});

test("unrelated load errors keep the existing mock-exam fallback", () => {
  assert.equal(getMockExamLoadError(new Error("network"), "en"), null);
});

test("Apple blueprint errors are explained, never shown as an empty exam", () => {
  for (const code of ["ACSP_BLUEPRINT_POOL_TOO_SMALL", "ACSP_BLUEPRINT_INVALID_SELECTION"]) {
    for (const lang of ["en", "it", "fr", "es"] as const) assert.ok(getMockExamLoadError({ detail: { code } }, lang));
  }
});

test("Apple first package unavailability is explained in all four languages", () => {
  for (const lang of ["en", "it", "fr", "es"] as const) {
    const message = getMockExamLoadError({ detail: { code: "MOCK_EXAM_FIRST_PACKAGE_UNAVAILABLE" } }, lang);
    assert.ok(message);
    assert.match(message!, /topic|sujet|tema/);
  }
});

test("transient mock-exam load errors propagate so QuizEngine can retry without closing the attempt", () => {
  for (const error of [
    Object.assign(new Error("rate limited"), { status: 429, retryAfterSec: 12 }),
    Object.assign(new Error("upstream timeout"), { status: 503 }),
    Object.assign(new Error("timeout"), { name: "TimeoutError" }),
    new TypeError("Failed to fetch"),
  ]) {
    assert.throws(() => rethrowMockExamLoadError(error, "en"), (thrown: unknown) => thrown === error);
  }
});

test("known non-transient mock-exam load errors become explicit localized messages", () => {
  assert.throws(
    () => rethrowMockExamLoadError({ detail: { code: "CEH_BLUEPRINT_POOL_TOO_SMALL" } }, "it"),
    (thrown: unknown) => thrown instanceof Error && /temporaneamente non è disponibile|temporaneamente/.test(thrown.message),
  );
});

test("unknown non-transient mock-exam load errors propagate instead of becoming an empty pool", () => {
  const error = Object.assign(new Error("forbidden"), { status: 403 });
  assert.throws(() => rethrowMockExamLoadError(error, "en"), (thrown: unknown) => thrown === error);
});
