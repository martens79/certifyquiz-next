import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import NetworkPlus from "../src/certifications/data/NetworkPlus";
import ExamBlueprintCard from "../src/components/certification/ExamBlueprintCard";

// CompTIA N10-009 official Exam Objectives, version 4.0, page 3.
// Backend mock quotas (90 questions): 21/18/17/13/21.
const expected = [
  ["Networking Concepts", 23],
  ["Network Implementation", 20],
  ["Network Operations", 19],
  ["Network Security", 14],
  ["Network Troubleshooting", 24],
] as const;

test("Network+ N10-009 blueprint uses the official domain weights", () => {
  const b = NetworkPlus.examBlueprint;
  assert.equal(b.examCode, "N10-009");
  assert.deepEqual(b.domains.map(d => [d.name, d.percentage]), expected);
  assert.equal(b.domains.reduce((sum, d) => sum + d.percentage, 0), 100);
});

test("Network+ blueprint renders correct weights in all four languages", () => {
  for (const lang of ["it", "en", "fr", "es"] as const) {
    const html = renderToStaticMarkup(createElement(ExamBlueprintCard, {
      blueprint: NetworkPlus.examBlueprint, lang,
    }));
    for (const [name, weight] of expected) {
      assert.ok(html.includes(name), `${lang}: missing domain ${name}`);
      assert.ok(html.includes(`${weight}%`), `${lang}: missing weight ${weight}%`);
    }
  }
});
