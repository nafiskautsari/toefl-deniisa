import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { answers, attempts, attemptSections, type AttemptMode, type AttemptRow } from "@/db/schema";
import { getTest } from "./content/load";
import { SECTION_ORDER, type SectionKey, type TestContent } from "./content/types";
import { convertSection, totalScore } from "./scoring";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface AttemptSectionState {
  key: SectionKey;
  elapsedSec: number;
  startedAt: number | null;
  finishedAt: number | null;
  raw: number | null;
  converted: number | null;
}

export interface AttemptState {
  id: string;
  testId: string;
  mode: AttemptMode;
  status: AttemptRow["status"];
  sections: SectionKey[];
  currentSectionIdx: number;
  currentSection: SectionKey;
  phase: AttemptRow["phase"];
  currentIndex: number;
  totalScore: number | null;
  createdAt: number;
  completedAt: number | null;
  sectionStates: Record<string, AttemptSectionState>;
  /** questionId → { choice, flagged } */
  answers: Record<string, { choice: string | null; flagged: boolean }>;
}

export class AttemptError extends Error {}

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

function toState(
  row: AttemptRow,
  sectionRows: (typeof attemptSections.$inferSelect)[],
  answerRows: (typeof answers.$inferSelect)[],
): AttemptState {
  const sections = JSON.parse(row.sections) as SectionKey[];
  const sectionStates: AttemptState["sectionStates"] = {};
  for (const s of sectionRows) {
    sectionStates[s.sectionKey] = {
      key: s.sectionKey as SectionKey,
      elapsedSec: s.elapsedSec,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      raw: s.raw,
      converted: s.converted,
    };
  }
  const ans: AttemptState["answers"] = {};
  for (const a of answerRows) ans[a.questionId] = { choice: a.choice, flagged: a.flagged };
  return {
    id: row.id,
    testId: row.testId,
    mode: row.mode,
    status: row.status,
    sections,
    currentSectionIdx: row.currentSectionIdx,
    currentSection: sections[Math.min(row.currentSectionIdx, sections.length - 1)],
    phase: row.phase,
    currentIndex: row.currentIndex,
    totalScore: row.totalScore,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    sectionStates,
    answers: ans,
  };
}

export async function getAttemptState(id: string): Promise<AttemptState | null> {
  const db = await getDb();
  const row = await db.query.attempts.findFirst({ where: eq(attempts.id, id) });
  if (!row) return null;
  const [sectionRows, answerRows] = await Promise.all([
    db.select().from(attemptSections).where(eq(attemptSections.attemptId, id)),
    db.select().from(answers).where(eq(answers.attemptId, id)),
  ]);
  return toState(row, sectionRows, answerRows);
}

export async function getActiveAttempt(): Promise<AttemptRow | null> {
  const db = await getDb();
  const row = await db.query.attempts.findFirst({
    where: eq(attempts.status, "in_progress"),
    orderBy: desc(attempts.updatedAt),
  });
  return row ?? null;
}

export interface HistoryEntry {
  id: string;
  mode: AttemptMode;
  sections: SectionKey[];
  completedAt: number;
  totalScore: number | null;
  converted: Partial<Record<SectionKey, number>>;
  raw: Partial<Record<SectionKey, number>>;
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const db = await getDb();
  const rows = await db.query.attempts.findMany({
    where: eq(attempts.status, "completed"),
    orderBy: desc(attempts.completedAt),
  });
  const sectionRows = await db.select().from(attemptSections);
  return rows.map((r) => {
    const converted: HistoryEntry["converted"] = {};
    const raw: HistoryEntry["raw"] = {};
    for (const s of sectionRows) {
      if (s.attemptId !== r.id) continue;
      if (s.converted != null) converted[s.sectionKey as SectionKey] = s.converted;
      if (s.raw != null) raw[s.sectionKey as SectionKey] = s.raw;
    }
    return {
      id: r.id,
      mode: r.mode,
      sections: JSON.parse(r.sections),
      completedAt: r.completedAt ?? r.updatedAt,
      totalScore: r.totalScore,
      converted,
      raw,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Writing                                                             */
/* ------------------------------------------------------------------ */

async function requireInProgress(id: string): Promise<AttemptRow> {
  const db = await getDb();
  const row = await db.query.attempts.findFirst({ where: eq(attempts.id, id) });
  if (!row) throw new AttemptError("Attempt not found.");
  if (row.status !== "in_progress") throw new AttemptError("This attempt is no longer in progress.");
  return row;
}

function currentSectionOf(row: AttemptRow): SectionKey {
  return (JSON.parse(row.sections) as SectionKey[])[row.currentSectionIdx];
}

export async function createAttempt(mode: AttemptMode, section?: SectionKey, testId?: string): Promise<string> {
  const db = await getDb();
  const active = await getActiveAttempt();
  if (active) throw new AttemptError("You already have a test in progress. Continue or discard it first.");
  const test = getTest(testId);
  const sections = mode === "full" ? SECTION_ORDER : [section!];
  if (mode === "section" && !section) throw new AttemptError("Choose a section to practice.");

  const id = crypto.randomUUID();
  const now = Date.now();
  await db.insert(attempts).values({
    id,
    testId: test.id,
    mode,
    sections: JSON.stringify(sections),
    status: "in_progress",
    currentSectionIdx: 0,
    phase: "intro",
    currentIndex: 0,
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(attemptSections).values(sections.map((key) => ({ attemptId: id, sectionKey: key })));
  return id;
}

/** Intro screen → questions. */
export async function beginSection(id: string): Promise<void> {
  const row = await requireInProgress(id);
  if (row.phase !== "intro") return;
  const db = await getDb();
  const now = Date.now();
  const key = currentSectionOf(row);
  await db
    .update(attemptSections)
    .set({ startedAt: now })
    .where(and(eq(attemptSections.attemptId, id), eq(attemptSections.sectionKey, key)));
  await db.update(attempts).set({ phase: "questions", currentIndex: 0, updatedAt: now }).where(eq(attempts.id, id));
}

export async function saveAnswer(id: string, questionId: string, choice: string | null): Promise<void> {
  const row = await requireInProgress(id);
  assertQuestionInCurrentSection(row, questionId);
  const db = await getDb();
  const now = Date.now();
  await db
    .insert(answers)
    .values({ attemptId: id, questionId, choice, flagged: false, updatedAt: now })
    .onConflictDoUpdate({ target: [answers.attemptId, answers.questionId], set: { choice, updatedAt: now } });
}

export async function setFlag(id: string, questionId: string, flagged: boolean): Promise<void> {
  const row = await requireInProgress(id);
  assertQuestionInCurrentSection(row, questionId);
  const db = await getDb();
  const now = Date.now();
  await db
    .insert(answers)
    .values({ attemptId: id, questionId, choice: null, flagged, updatedAt: now })
    .onConflictDoUpdate({ target: [answers.attemptId, answers.questionId], set: { flagged, updatedAt: now } });
}

function assertQuestionInCurrentSection(row: AttemptRow, questionId: string) {
  if (row.phase !== "questions") throw new AttemptError("This section is not open.");
  const section = getTest(row.testId).sections[currentSectionOf(row)];
  if (!section.questions.some((q) => q.id === questionId)) {
    throw new AttemptError("That question belongs to a section that is closed.");
  }
}

/**
 * Save the position and the time spent in the current section.
 * Elapsed time only ever moves forward, so late or duplicate saves are harmless.
 */
export async function saveProgress(
  id: string,
  p: { sectionKey: SectionKey; elapsedSec?: number; currentIndex?: number },
): Promise<void> {
  const db = await getDb();
  const row = await db.query.attempts.findFirst({ where: eq(attempts.id, id) });
  if (!row || row.status !== "in_progress" || row.phase !== "questions") return;
  if (currentSectionOf(row) !== p.sectionKey) return;
  const now = Date.now();
  if (typeof p.currentIndex === "number" && Number.isFinite(p.currentIndex)) {
    const count = getTest(row.testId).sections[p.sectionKey].questions.length;
    const idx = Math.max(0, Math.min(count - 1, Math.floor(p.currentIndex)));
    await db.update(attempts).set({ currentIndex: idx, updatedAt: now }).where(eq(attempts.id, id));
  }
  if (typeof p.elapsedSec === "number" && Number.isFinite(p.elapsedSec)) {
    const where = and(eq(attemptSections.attemptId, id), eq(attemptSections.sectionKey, p.sectionKey));
    const current = await db.select().from(attemptSections).where(where);
    const prev = current[0]?.elapsedSec ?? 0;
    const next = Math.max(prev, Math.floor(p.elapsedSec));
    if (next !== prev) await db.update(attemptSections).set({ elapsedSec: next }).where(where);
  }
}

/** Score and close the current section. Moves to the break screen or completes the attempt. */
export async function finishSection(id: string, sectionKey: SectionKey, elapsedSec?: number): Promise<{ completed: boolean }> {
  const row = await requireInProgress(id);
  const key = currentSectionOf(row);
  // Already moved on (e.g. a double click) — nothing to do.
  if (key !== sectionKey || row.phase !== "questions") return { completed: false };

  if (typeof elapsedSec === "number") await saveProgress(id, { sectionKey, elapsedSec });

  const db = await getDb();
  const test = getTest(row.testId);
  const section = test.sections[key];
  const answerRows = await db.select().from(answers).where(eq(answers.attemptId, id));
  const byId = new Map(answerRows.map((a) => [a.questionId, a.choice]));
  const raw = section.questions.filter((q) => byId.get(q.id) === q.answer).length;
  const converted = convertSection(key, raw);
  const now = Date.now();

  await db
    .update(attemptSections)
    .set({ raw, converted, finishedAt: now })
    .where(and(eq(attemptSections.attemptId, id), eq(attemptSections.sectionKey, key)));

  const sections = JSON.parse(row.sections) as SectionKey[];
  const isLast = row.currentSectionIdx >= sections.length - 1;
  if (!isLast) {
    await db.update(attempts).set({ phase: "break", updatedAt: now }).where(eq(attempts.id, id));
    return { completed: false };
  }

  let total: number | null = null;
  if (row.mode === "full") {
    const rows = await db.select().from(attemptSections).where(eq(attemptSections.attemptId, id));
    const conv = Object.fromEntries(rows.map((r) => [r.sectionKey, r.converted ?? 31])) as Record<SectionKey, number>;
    total = totalScore(conv);
  }
  await db
    .update(attempts)
    .set({ status: "completed", totalScore: total, completedAt: now, updatedAt: now })
    .where(eq(attempts.id, id));
  return { completed: true };
}

/** Break screen → next section's intro. */
export async function continueAfterBreak(id: string): Promise<void> {
  const row = await requireInProgress(id);
  if (row.phase !== "break") return;
  const db = await getDb();
  await db
    .update(attempts)
    .set({ phase: "intro", currentSectionIdx: row.currentSectionIdx + 1, currentIndex: 0, updatedAt: Date.now() })
    .where(eq(attempts.id, id));
}

export async function discardAttempt(id: string): Promise<void> {
  const db = await getDb();
  await db
    .update(attempts)
    .set({ status: "abandoned", updatedAt: Date.now() })
    .where(and(eq(attempts.id, id), eq(attempts.status, "in_progress")));
}

/** Marks the attempt as recently used so it shows as "Continue your test". */
export async function touchAttempt(id: string): Promise<void> {
  const db = await getDb();
  await db.update(attempts).set({ updatedAt: Date.now() }).where(eq(attempts.id, id));
}

/* ------------------------------------------------------------------ */
/* Results                                                             */
/* ------------------------------------------------------------------ */

export interface SectionResult {
  key: SectionKey;
  title: string;
  raw: number;
  total: number;
  converted: number;
  elapsedSec: number;
  breakdown: { key: string; label: string; correct: number; total: number }[];
}

export interface AttemptResults {
  totalScore: number | null;
  /** Score used to pick the encouraging line (section practice: converted × 10). */
  cheerScore: number;
  sections: SectionResult[];
}

export function computeResults(state: AttemptState, test: TestContent): AttemptResults {
  const sections: SectionResult[] = state.sections.map((key) => {
    const content = test.sections[key];
    const st = state.sectionStates[key];
    const breakdown = content.breakdown.map((b) => {
      const qs = content.questions.filter((q) => q.breakdownKey === b.key);
      return {
        ...b,
        total: qs.length,
        correct: qs.filter((q) => state.answers[q.id]?.choice === q.answer).length,
      };
    });
    const raw = st?.raw ?? breakdown.reduce((n, b) => n + b.correct, 0);
    return {
      key,
      title: content.title,
      raw,
      total: content.questions.length,
      converted: st?.converted ?? convertSection(key, raw),
      elapsedSec: st?.elapsedSec ?? 0,
      breakdown,
    };
  });
  const cheerScore =
    state.totalScore ?? Math.round(sections.reduce((n, s) => n + s.converted, 0) / sections.length) * 10;
  return { totalScore: state.totalScore, cheerScore, sections };
}
