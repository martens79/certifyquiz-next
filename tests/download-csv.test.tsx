import assert from "node:assert/strict";
import test from "node:test";
import { csvCell, downloadCsv, rowsToCsv } from "../src/lib/download-csv";

const DANGEROUS = [
  "=1+1", "=HYPERLINK(\"http://evil.invalid\",\"x\")", "+1+cmd|' /C calc'!A0", "@SUM(A1:A9)", "-1+1", "-cmd",
  "\t=1", "\r=1", "\n=1",
];
for (const value of DANGEROUS) {
  test(`formula neutralised: ${JSON.stringify(value)}`, () => {
    assert.equal(csvCell(value), `"'${value.replace(/"/g, '""')}"`);
  });
}

test("ordinary values, numbers and empty cells are unchanged", () => {
  for (const [value, expected] of [
    ["Mario Rossi", '"Mario Rossi"'], ["user@example.invalid", '"user@example.invalid"'], [-5, '"-5"'], ["-3.5", '"-3.5"'],
    [0, '"0"'], [false, '"false"'], [null, '""'], [undefined, '""'], ['say "hi"', '"say ""hi"""'], ["a, b\nc", '"a, b\nc"'],
  ] as const) assert.equal(csvCell(value), expected);
});

test("rows keep the same layout and unsafe headers are protected too", () => {
  assert.equal(rowsToCsv([{ id: 1, name: "=A1" }, { id: 2, name: "ok" }]), 'id,name\n"1","\'=A1"\n"2","ok"');
  assert.equal(rowsToCsv([{ "=cmd": 1 }]), '"\'=cmd"\n"1"');
  assert.equal(rowsToCsv([]), "");
});

test("downloadCsv writes the protected content", async () => {
  const g = globalThis as any;
  const saved = { window: g.window, document: g.document, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  const blobs: Blob[] = [];
  const clicked: string[] = [];
  const alerts: string[] = [];
  g.window = { alert: (m: string) => alerts.push(m) };
  g.document = { createElement: () => ({ click() { clicked.push((this as any).download); } }) };
  URL.createObjectURL = (b: Blob) => { blobs.push(b); return "blob:fixture"; };
  URL.revokeObjectURL = () => {};
  try {
    downloadCsv("members.csv", [{ username: "=2+5", email: "member@example.invalid" }]);
    downloadCsv("empty.csv", []);
    assert.deepEqual(clicked, ["members.csv"]);
    assert.equal(alerts.length, 1);
    assert.equal(await blobs[0].text(), 'username,email\n"\'=2+5","member@example.invalid"');
  } finally {
    g.window = saved.window; g.document = saved.document;
    URL.createObjectURL = saved.create; URL.revokeObjectURL = saved.revoke;
  }
});
