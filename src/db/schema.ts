import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export type AttemptMode = "full" | "section";
export type AttemptStatus = "in_progress" | "completed" | "abandoned";
/** Where the user is inside the current section. */
export type AttemptPhase = "intro" | "questions" | "break";

export const attempts = sqliteTable("attempts", {
  id: text("id").primaryKey(),
  testId: text("test_id").notNull(),
  mode: text("mode").$type<AttemptMode>().notNull(),
  /** JSON array of section keys in the order they are taken. */
  sections: text("sections").notNull(),
  status: text("status").$type<AttemptStatus>().notNull().default("in_progress"),
  currentSectionIdx: integer("current_section_idx").notNull().default(0),
  phase: text("phase").$type<AttemptPhase>().notNull().default("intro"),
  /** Current question index within the current section. */
  currentIndex: integer("current_index").notNull().default(0),
  totalScore: integer("total_score"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  completedAt: integer("completed_at"),
});

export const attemptSections = sqliteTable(
  "attempt_sections",
  {
    attemptId: text("attempt_id").notNull(),
    sectionKey: text("section_key").notNull(),
    /** Seconds actually spent in the question phase (timer is paused while away). */
    elapsedSec: integer("elapsed_sec").notNull().default(0),
    startedAt: integer("started_at"),
    finishedAt: integer("finished_at"),
    raw: integer("raw"),
    converted: integer("converted"),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.sectionKey] })],
);

export const answers = sqliteTable(
  "answers",
  {
    attemptId: text("attempt_id").notNull(),
    questionId: text("question_id").notNull(),
    choice: text("choice"),
    flagged: integer("flagged", { mode: "boolean" }).notNull().default(false),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.questionId] })],
);

export type AttemptRow = typeof attempts.$inferSelect;
export type AttemptSectionRow = typeof attemptSections.$inferSelect;
export type AnswerRow = typeof answers.$inferSelect;

/** Plain SQL used to create the tables on first run (kept in sync with the Drizzle schema above). */
export const INIT_SQL = [
  `CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    test_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    sections TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress',
    current_section_idx INTEGER NOT NULL DEFAULT 0,
    phase TEXT NOT NULL DEFAULT 'intro',
    current_index INTEGER NOT NULL DEFAULT 0,
    total_score INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    completed_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS attempt_sections (
    attempt_id TEXT NOT NULL,
    section_key TEXT NOT NULL,
    elapsed_sec INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER,
    finished_at INTEGER,
    raw INTEGER,
    converted INTEGER,
    PRIMARY KEY (attempt_id, section_key)
  )`,
  `CREATE TABLE IF NOT EXISTS answers (
    attempt_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    choice TEXT,
    flagged INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (attempt_id, question_id)
  )`,
  `CREATE INDEX IF NOT EXISTS attempts_status_idx ON attempts (status)`,
];
