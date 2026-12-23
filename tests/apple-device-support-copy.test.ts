import assert from "node:assert/strict";
import test from "node:test";
import Apple from "../src/certifications/data/apple-device-support.ts";
import { APPLE_DEVICE_SUPPORT_MOCK_COPY } from "../src/lib/apple-device-support-release.ts";
import { getExamSpecForCert } from "../src/lib/exam-specs.ts";

const LANGS = ["en", "it", "fr", "es"] as const;
const texts = (lang: (typeof LANGS)[number]) => [
  Apple.description?.[lang] ?? "",
  ...(Apple.extraContent?.guideSections?.[lang] ?? []).flatMap(s => [s.title, ...s.paragraphs]),
];

test("Apple landing copy never hardcodes a question count (counts come from the API)", () => {
  for (const lang of LANGS) {
    // Unica eccezione: le "circa 80 domande" sono un dato dell'esame Apple (sup030), non il nostro inventario.
    const joined = texts(lang).join("\n").replace(/\b80 (?=domande|questions|preguntas)/g, "");
    // 45 / 85 / 121 / 240 and 180 / 960 translation tallies must not appear as claims.
    assert.doesNotMatch(joined, /\b(?:45|85|121|240|180|960)\b/, `${lang}: hardcoded inventory number`);
    assert.doesNotMatch(joined, /\b\d+\s+(?:original\s+)?(?:questions?|domande|questions|preguntas)\b/i, `${lang}: numeric question claim`);
  }
  assert.doesNotMatch(JSON.stringify(Apple.title), /\d{2,}/);
});

test("Apple landing copy points to the current exam edition and does not present unpublished Apple localisations as available", () => {
  for (const lang of LANGS) {
    const exam = texts(lang).join("\n");
    assert.match(exam, /iOS 27/, `${lang}: current edition missing`);
    assert.match(exam, /iPadOS 27/, `${lang}: current edition missing`);
    assert.match(exam, /macOS 27/, `${lang}: current edition missing`);
    // Dalla release iOS 27 le nostre domande seguono l'edizione corrente: nessun riferimento alla precedente.
    assert.doesNotMatch(exam, /iOS 26|iPadOS 26|Tahoe/, `${lang}: previous edition still mentioned`);
    // The localisations are only ANNOUNCED for 28 January 2027.
    assert.match(exam, /28 (?:January|gennaio|janvier|de enero de) 2027|28 January 2027/, `${lang}: announced date missing`);
    assert.match(exam, /annunciato|announced|annoncé|anunciado/i, `${lang}: must say "announced"`);
    assert.doesNotMatch(exam, /(?:già|déjà|ya|already)\s+(?:disponibil|disponible|available)/i, `${lang}: localisation claimed as available`);
  }
});

test("Apple landing copy keeps the official names, no exam code and the independence statement", () => {
  for (const lang of LANGS) {
    const exam = texts(lang).join("\n");
    assert.match(exam, /Apple Device Support Exam|Apple Device Support/);
    assert.match(exam, /Apple Certified Support Professional/);
    assert.doesNotMatch(exam, /9L0-3023/);
    assert.match(exam, /dump/i);
  }
  assert.equal(Apple.examBlueprint?.lastVerifiedAt, "2026-12-23");
  assert.match(Apple.examBlueprint?.officialSourceUrl ?? "", /^https:\/\/it-training\.apple\.com\/support\/tutorials\/course\/sup020\/$/);
});

test("Apple registry descriptions stay free of obsolete counts and of the old first-package wording with numbers", () => {
  for (const lang of LANGS) {
    const d = Apple.description![lang]!;
    assert(d.length >= 150 && d.length <= 400, `${lang}: description length ${d.length}`);
    assert.doesNotMatch(d.replace(/(?:iOS|iPadOS|macOS) 27/g, ""), /\b\d{2,3}\b/);
  }
});

test("Apple SEO metadata: four localized titles and descriptions, within search limits, no counts and no affiliation claim", () => {
  const titles = LANGS.map(l => Apple.metaTitle![l]!);
  const descriptions = LANGS.map(l => Apple.metaDescription![l]!);
  assert.equal(new Set(titles).size, 4);
  assert.equal(new Set(descriptions).size, 4);
  for (const t of titles) assert(t.length >= 40 && t.length <= 60, `${t.length}: ${t}`);
  for (const d of descriptions) {
    assert(d.length >= 120 && d.length <= 160, `${d.length}: ${d}`);
    assert.doesNotMatch(d, /\b\d+\s+(?:questions?|domande|preguntas)\b/i);
    assert.doesNotMatch(d, /gratis|gratuit|free|official|ufficial|officiel|oficial/i);
  }
});

test("Apple FAQ: same three questions in every language, exam facts as published by Apple, independence stated", () => {
  for (const lang of LANGS) {
    const faq = Apple.extraContent!.faq![lang];
    assert.equal(faq.length, 3);
    const joined = faq.map(f => f.a).join(" ");
    assert.match(joined, /\b80\b/); assert.match(joined, /\b120\b/); assert.match(joined, /\b75\b/);
    assert.match(joined, /not affiliated|non è affiliato|ni affilié|no está afiliado/);
  }
});

test("Apple mock copy: server spec mirrored, didactic split declared, single-answer limit declared", () => {
  assert.deepEqual(getExamSpecForCert(74, 397), { questions: 80, durationSec: 7200 });
  for (const lang of LANGS) {
    const c = APPLE_DEVICE_SUPPORT_MOCK_COPY[lang];
    assert.match(c.desc, /80.*120.*75/);
    assert.match(c.note, /Apple (?:non pubblica|does not publish|ne publie pas|no publica)/);
    assert.match(c.note, /risposta singola|single answer|une seule réponse|una sola respuesta/);
  }
});
