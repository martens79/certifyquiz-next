import assert from "node:assert/strict";
import test from "node:test";

import { EXAM_SPECS_BY_CERT_ID, MOCK_ONLY_EXAM_SPECS_BY_CERT_ID, getExamSpecForCert, getMockExamSpecForCert } from "../src/lib/exam-specs.ts";

// certification_id di produzione: 33 = Cisco CCST Networking, 34 = Cisco CCST Cybersecurity.
// La spec di CCST Cybersecurity era registrata sull'id 12 (inesistente): la mock-exam
// ricadeva sul fallback generico (fino a 60 domande) invece di 50 domande in 60 minuti.

// CCST Cybersecurity: l'esame Cisco 100-160 dura 50 minuti; Cisco non dichiara il numero di domande
// (50 e' una scelta di prodotto). Deve coincidere con MOCK_EXAM_SPECS[34] del backend.
test("CCST Cybersecurity (id 34) has its own spec: 50 questions in 50 minutes", () => {
  assert.deepEqual(getExamSpecForCert(34, 300), { questions: 50, durationSec: 3000 });
});

test("DP-900 keeps the internal 60-question policy and the verified 45-minute duration", () => {
  assert.deepEqual(getExamSpecForCert(52, 300), { questions: 60, durationSec: 2700 });
});

test("the spec is no longer registered under the non-existent id 12", () => {
  assert.equal(EXAM_SPECS_BY_CERT_ID[12], undefined);
});

test("CCST Networking (id 33): 50 questions in the 50 minutes published by Cisco", () => {
  assert.deepEqual(getExamSpecForCert(33, 300), { questions: 50, durationSec: 3000 });
});

test("an unknown certification still falls back to at most 60 questions, 60 seconds each", () => {
  assert.deepEqual(getExamSpecForCert(999999, 300), { questions: 60, durationSec: 3600 });
  assert.deepEqual(getExamSpecForCert(999999, 20), { questions: 20, durationSec: 1200 });
  assert.deepEqual(getExamSpecForCert(null, 10), { questions: 10, durationSec: 600 });
});

// Stessa tabella nel backend: test/questionDelivery.test.js ("specifiche verificate il 24/12/2026").
// Se cambia un valore qui, va cambiato anche la', nello stesso rilascio.
const VERIFIED_20261224: [number, number, number][] = [
  [1, 70, 60], [7, 100, 180], [16, 40, 45], [22, 60, 135], [26, 53, 75], [33, 50, 50],
  [32, 65, 90], [36, 65, 90], [41, 60, 90], [51, 60, 100], [53, 80, 60], [71, 65, 130], [72, 50, 120], [77, 90, 165],
];

test("specifiche verificate il 24/12/2026: domande e minuti della simulazione", () => {
  for (const [id, questions, minutes] of VERIFIED_20261224) {
    assert.deepEqual(getMockExamSpecForCert(id, 1000), { questions, durationSec: minutes * 60 }, `cert ${id}`);
  }
});

test("le voci solo-mock non cambiano il timer della modalita' EXAM dei topic", () => {
  for (const id of Object.keys(MOCK_ONLY_EXAM_SPECS_BY_CERT_ID).map(Number)) {
    assert.equal(EXAM_SPECS_BY_CERT_ID[id], undefined);
    assert.deepEqual(getExamSpecForCert(id, 300), { questions: 60, durationSec: 3600 });
  }
});

test("nessuna simulazione promette piu' domande di quante il server ne consegni (100, CEH 125)", () => {
  for (const [id, spec] of Object.entries({ ...EXAM_SPECS_BY_CERT_ID, ...MOCK_ONLY_EXAM_SPECS_BY_CERT_ID })) {
    assert.ok(spec.questions <= (Number(id) === 9 ? 125 : 100), `cert ${id}`);
  }
});

test("getMockExamSpecForCert ricade sulla tabella principale e sul fallback", () => {
  assert.deepEqual(getMockExamSpecForCert(10, 1489), getExamSpecForCert(10, 1489));
  assert.deepEqual(getMockExamSpecForCert(999999, 20), { questions: 20, durationSec: 1200 });
  assert.deepEqual(getMockExamSpecForCert(null, 10), { questions: 10, durationSec: 600 });
});
