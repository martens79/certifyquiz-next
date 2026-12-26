import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import ExamBlueprintCard from "../src/components/certification/ExamBlueprintCard";
import type { ExamBlueprint } from "../src/certifications/types";

const WITH_PERCENTAGES: ExamBlueprint = {
  examName: "Test Certification Exam",
  examCode: "TEST-101",
  examVersion: "v1",
  provider: "Test Provider",
  officialSourceName: "Official test source",
  officialSourceUrl: "https://example.com/official",
  officialExamPageUrl: "https://example.com/exam",
  lastVerifiedAt: "2026-08-01",
  domains: [
    { name: "Domain one", percentage: 60 },
    { name: "Domain two", percentage: 40 },
  ],
};

test("renders a verified blueprint with percentages and a safe external link", () => {
  const html = renderToStaticMarkup(
    createElement(ExamBlueprintCard, { blueprint: WITH_PERCENTAGES, lang: "en" })
  );

  assert.match(html, /Official exam blueprint/);
  assert.match(html, /Test Certification Exam/);
  assert.match(html, /Domain one/);
  assert.match(html, /60%/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /Official exam page/);
});

test("renders domains without inventing weights", () => {
  const html = renderToStaticMarkup(
    createElement(ExamBlueprintCard, {
      blueprint: {
        ...WITH_PERCENTAGES,
        domains: [{ name: "Published domain" }],
      },
      lang: "it",
    })
  );

  assert.match(html, /Published domain/);
  assert.match(html, /non indica un peso percentuale/);
  assert.doesNotMatch(html, /%/);
});

test("renders nothing when a certification has no blueprint", () => {
  assert.equal(
    renderToStaticMarkup(createElement(ExamBlueprintCard, { lang: "fr" })),
    ""
  );
});

test("supports all four interface languages", () => {
  const headings = {
    it: "Programma ufficiale dell’esame",
    en: "Official exam blueprint",
    fr: "Programme officiel de l’examen",
    es: "Programa oficial del examen",
  } as const;

  for (const lang of ["it", "en", "fr", "es"] as const) {
    const html = renderToStaticMarkup(
      createElement(ExamBlueprintCard, { blueprint: WITH_PERCENTAGES, lang })
    );
    assert.match(html, new RegExp(headings[lang]));
  }
});

test("CCNA: avviso v2.0 nelle quattro lingue, date Cisco, programma v1.1 invariato, fonte v2.0 raggiungibile", async () => {
  const { default: CCNA } = await import("../src/certifications/data/CCNA");
  const dates = { it: ["2 febbraio 2027", "3 febbraio 2027"], en: ["February 2, 2027", "February 3, 2027"], fr: ["2 février 2027", "3 février 2027"], es: ["2 de febrero de 2027", "3 de febrero de 2027"] } as const;
  for (const lang of ["it", "en", "fr", "es"] as const) {
    const html = renderToStaticMarkup(createElement(ExamBlueprintCard, { blueprint: CCNA.examBlueprint, lang }));
    for (const d of dates[lang]) assert.ok(html.includes(d), `${lang}: ${d}`);
    assert.ok(html.includes("200-301_CCNA_v2.0_Exam_Topics_PDF.pdf"), lang);
    assert.ok(html.includes("CertifyQuiz") && /v1\.1/.test(html));
  }
  assert.equal(CCNA.examBlueprint?.examVersion, "v1.1");
  assert.deepEqual(CCNA.examBlueprint?.domains.map((d) => d.percentage), [20, 20, 25, 10, 15, 10]);
});
