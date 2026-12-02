/**
 * Validates every test in content/tests: schema, ITP question counts,
 * unique IDs and answer-key balance.  Run with `npm run content:check`.
 */
import fs from "node:fs";
import path from "node:path";
import { buildTest } from "../src/lib/content/build";
import { readTestFiles } from "../src/lib/content/load";
import type { TestContent } from "../src/lib/content/types";

const EXPECTED = {
  listening: { total: 50, parts: { A: 30, B: 8, C: 12 }, groups: { A: 30, B: 2, C: 3 } },
  structure: { total: 40, parts: { structure: 15, written: 25 } },
  reading: { total: 50, passages: 5, perPassage: 10 },
};

function check(test: TestContent): string[] {
  const errors: string[] = [];
  const expect = (cond: boolean, msg: string) => {
    if (!cond) errors.push(msg);
  };

  const L = test.sections.listening;
  expect(L.questions.length === EXPECTED.listening.total, `Listening has ${L.questions.length} questions (expected 50)`);
  for (const [part, n] of Object.entries(EXPECTED.listening.parts)) {
    const c = L.questions.filter((q) => q.part === part).length;
    expect(c === n, `Listening Part ${part} has ${c} questions (expected ${n})`);
  }
  for (const [part, n] of Object.entries(EXPECTED.listening.groups)) {
    const c = Object.values(L.groups).filter((g) => g.part === part).length;
    expect(c === n, `Listening Part ${part} has ${c} groups (expected ${n})`);
  }
  for (const g of Object.values(L.groups)) {
    if (g.part === "A") expect(g.questionIds.length === 1, `Part A group ${g.id} must have exactly 1 question`);
    else expect(g.questionIds.length === 4, `Part ${g.part} group ${g.id} must have 4 questions`);
  }
  // Parts must be in order A, B, C.
  const partOrder = L.questions.map((q) => q.part).join("");
  expect(/^A*B*C*$/.test(partOrder), "Listening parts must be ordered A, B, C");

  const S = test.sections.structure;
  expect(S.questions.length === EXPECTED.structure.total, `Structure has ${S.questions.length} questions (expected 40)`);
  for (const [part, n] of Object.entries(EXPECTED.structure.parts)) {
    const c = S.questions.filter((q) => q.part === part).length;
    expect(c === n, `Structure part "${part}" has ${c} questions (expected ${n})`);
  }

  const R = test.sections.reading;
  const passages = Object.values(R.groups);
  expect(R.questions.length === EXPECTED.reading.total, `Reading has ${R.questions.length} questions (expected 50)`);
  expect(passages.length === EXPECTED.reading.passages, `Reading has ${passages.length} passages (expected 5)`);
  for (const p of passages) {
    expect(p.questionIds.length === EXPECTED.reading.perPassage, `Passage ${p.id} has ${p.questionIds.length} questions (expected 10)`);
  }

  // Options in a question must be distinct.
  for (const s of Object.values(test.sections)) {
    for (const q of s.questions) {
      expect(new Set(q.options).size === 4, `${q.id}: options must be distinct`);
    }
  }
  return errors;
}

function report(test: TestContent) {
  for (const s of Object.values(test.sections)) {
    const dist: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const q of s.questions) dist[q.answer]++;
    console.log(`  ${s.title.padEnd(32)} ${String(s.questions.length).padStart(3)} Q   answers A:${dist.A} B:${dist.B} C:${dist.C} D:${dist.D}`);
  }
  for (const g of Object.values(test.sections.reading.groups)) {
    const words = (g.paragraphs ?? []).join(" ").split(/\s+/).length;
    console.log(`  ${g.id} "${g.title}" — ${words} words`);
  }
  for (const g of Object.values(test.sections.listening.groups)) {
    if (g.part === "A") continue;
    const words = (g.script ?? []).map((l) => l.text).join(" ").split(/\s+/).length;
    console.log(`  ${g.id} (Part ${g.part}) — ${words} words`);
  }
}

const root = path.join(process.cwd(), "content", "tests");
let failed = false;
for (const id of fs.readdirSync(root)) {
  if (!fs.statSync(path.join(root, id)).isDirectory()) continue;
  console.log(`\n${id}`);
  try {
    const test = buildTest(readTestFiles(id));
    report(test);
    const errors = check(test);
    if (errors.length) {
      failed = true;
      for (const e of errors) console.log(`  ✗ ${e}`);
    } else console.log("  ✓ OK");
  } catch (err) {
    failed = true;
    console.log(`  ✗ ${err instanceof Error ? err.message : String(err)}`);
  }
}
process.exit(failed ? 1 : 0);
