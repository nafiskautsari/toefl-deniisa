import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Use a throwaway database for these tests.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "toefl-test-"));
process.env.TOEFL_DATA_DIR = dir;

type Attempts = typeof import("./attempts");
let A: Attempts;
let test: import("./content/types").TestContent;

beforeAll(async () => {
  A = await import("./attempts");
  test = (await import("./content/load")).getTest();
});

afterAll(() => {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    /* the DB file may still be open on Windows */
  }
});

async function answerAll(id: string, key: "listening" | "structure" | "reading", correct: boolean) {
  for (const q of test.sections[key].questions) {
    const wrong = q.answer === "A" ? "B" : "A";
    await A.saveAnswer(id, q.id, correct ? q.answer : wrong);
  }
}

describe("attempt lifecycle", () => {
  it("runs a full test through all three sections and scores 677 when everything is correct", async () => {
    const id = await A.createAttempt("full");

    for (const key of ["listening", "structure", "reading"] as const) {
      let s = (await A.getAttemptState(id))!;
      expect(s.currentSection).toBe(key);
      expect(s.phase).toBe("intro");
      await A.beginSection(id);
      await answerAll(id, key, true);
      const { completed } = await A.finishSection(id, key, 100);
      s = (await A.getAttemptState(id))!;
      if (key !== "reading") {
        expect(completed).toBe(false);
        expect(s.phase).toBe("break");
        // answers to a closed section are rejected
        await expect(A.saveAnswer(id, test.sections[key].questions[0].id, "A")).rejects.toThrow();
        await A.continueAfterBreak(id);
      } else {
        expect(completed).toBe(true);
      }
    }

    const final = (await A.getAttemptState(id))!;
    expect(final.status).toBe("completed");
    expect(final.totalScore).toBe(677);
    const results = A.computeResults(final, test);
    expect(results.sections.map((s) => s.raw)).toEqual([50, 40, 50]);
    expect(results.sections[0].breakdown.map((b) => b.correct)).toEqual([30, 8, 12]);
  });

  it("scores a section practice with nothing correct at the section minimum", async () => {
    const id = await A.createAttempt("section", "structure");
    await A.beginSection(id);
    await answerAll(id, "structure", false);
    const { completed } = await A.finishSection(id, "structure", 50);
    expect(completed).toBe(true);
    const s = (await A.getAttemptState(id))!;
    expect(s.sectionStates.structure.raw).toBe(0);
    expect(s.sectionStates.structure.converted).toBe(31);
    expect(s.totalScore).toBeNull();
  });

  it("saves progress, never lets elapsed time go backwards, and discards", async () => {
    const id = await A.createAttempt("section", "reading");
    await A.beginSection(id);
    await A.saveProgress(id, { sectionKey: "reading", elapsedSec: 120, currentIndex: 7 });
    await A.saveProgress(id, { sectionKey: "reading", elapsedSec: 90 }); // a late, stale save
    await A.saveProgress(id, { sectionKey: "listening", elapsedSec: 999 }); // wrong section: ignored
    let s = (await A.getAttemptState(id))!;
    expect(s.sectionStates.reading.elapsedSec).toBe(120);
    expect(s.currentIndex).toBe(7);

    await A.setFlag(id, test.sections.reading.questions[3].id, true);
    s = (await A.getAttemptState(id))!;
    expect(s.answers[test.sections.reading.questions[3].id]).toEqual({ choice: null, flagged: true });

    // A second attempt can be started while this one is unfinished; both stay in progress.
    const other = await A.createAttempt("full");
    expect((await A.getActiveAttempts()).map((a) => a.id).sort()).toEqual([id, other].sort());

    await A.discardAttempt(id);
    expect((await A.getActiveAttempts()).map((a) => a.id)).toEqual([other]);
    // The other attempt is untouched and still usable.
    await A.beginSection(other);
    await A.saveAnswer(other, test.sections.listening.questions[0].id, "B");
    expect((await A.getAttemptState(other))!.answers[test.sections.listening.questions[0].id].choice).toBe("B");
    await A.discardAttempt(other);
    expect(await A.getActiveAttempts()).toEqual([]);
    const history = await A.getHistory();
    expect(history.some((h) => h.id === id)).toBe(false);
    expect(history).toHaveLength(2);
  });
});
