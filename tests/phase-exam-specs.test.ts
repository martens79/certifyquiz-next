import assert from "node:assert/strict";
import test from "node:test";

import { PHASE_EXAMS_BY_CERT_ID, PHASE_EXAM_COPY, getPhaseExamConfig } from "../src/lib/phase-exam-specs";
import { getMockExamLoadError } from "../src/lib/mock-exam-errors";

const LANGS = ["it", "en", "fr", "es"] as const;

test("phase exams are off unless the public flag is set at build time", () => {
  assert.equal(process.env.NEXT_PUBLIC_PEKIT_PHASE_EXAMS_ENABLED, undefined);
  assert.equal(getPhaseExamConfig(5), null);
  assert.equal(getPhaseExamConfig(10), null);
  assert.equal(getPhaseExamConfig(null), null);
});

test("PEKIT: four phases of 36 questions in 45 minutes, 70% pass mark (mirror of the backend spec)", () => {
  const { phases, passPct } = PHASE_EXAMS_BY_CERT_ID[5];
  assert.equal(passPct, 70);
  assert.deepEqual(phases.map((p) => p.phaseKey), ["f1", "f2", "f3", "f4"]);
  assert.ok(phases.every((p) => p.questions === 36 && p.durationSec === 2700));
});

test("copy is localized and PHASE_REQUIRED is explained in every language", () => {
  const messages = LANGS.map((lang) => getMockExamLoadError({ detail: { code: "PHASE_REQUIRED" } }, lang));
  assert.equal(new Set(messages).size, 4);
  for (const lang of LANGS) assert.match(PHASE_EXAM_COPY[lang].intro(36, 45, 70), /36.*45.*70/);
});
