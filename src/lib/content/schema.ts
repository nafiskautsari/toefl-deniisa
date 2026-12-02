import { z } from "zod";

export const LETTERS = ["A", "B", "C", "D"] as const;
export const letter = z.enum(LETTERS);
export type Letter = z.infer<typeof letter>;

const options = z.array(z.string().min(1)).length(4);

export const speaker = z.enum(["man", "woman", "narrator"]);
export type Speaker = z.infer<typeof speaker>;

export const scriptLine = z.object({
  speaker,
  text: z.string().min(1),
});
export type ScriptLine = z.infer<typeof scriptLine>;

/* ---------------- Listening ---------------- */

const listeningQuestion = z.object({
  id: z.string(),
  /** Spoken by the narrator; shown on screen only in review. */
  spokenQuestion: z.string().min(1),
  options,
  answer: letter,
  explanation: z.string().min(1),
});

export const listeningGroup = z.object({
  id: z.string(),
  part: z.enum(["A", "B", "C"]),
  /** Narrator intro before the script, e.g. "Listen to a conversation between two students." */
  intro: z.string().optional(),
  script: z.array(scriptLine).min(1),
  questions: z.array(listeningQuestion).min(1),
});

export const listeningSection = z.object({
  directions: z.object({ A: z.string(), B: z.string(), C: z.string() }),
  groups: z.array(listeningGroup),
});

/* ---------------- Structure & Written Expression ---------------- */

const structureQuestion = z.object({
  id: z.string(),
  /** Use "____" to mark the blank. */
  stem: z.string().includes("____"),
  options,
  answer: letter,
  explanation: z.string().min(1),
});

const writtenQuestion = z.object({
  id: z.string(),
  /** The sentence with exactly four [underlined] parts, which become A, B, C, D in order. */
  sentence: z.string().min(1),
  answer: letter,
  correctedSentence: z.string().min(1),
  explanation: z.string().min(1),
});

export const structureSection = z.object({
  directions: z.object({ structure: z.string(), written: z.string() }),
  structure: z.array(structureQuestion),
  written: z.array(writtenQuestion),
});

/* ---------------- Reading ---------------- */

const readingQuestion = z.object({
  id: z.string(),
  stem: z.string().min(1),
  options,
  answer: letter,
  explanation: z.string().min(1),
});

export const readingPassage = z.object({
  id: z.string(),
  title: z.string(),
  /** Paragraphs of the passage. */
  paragraphs: z.array(z.string().min(1)).min(1),
  questions: z.array(readingQuestion).min(1),
});

export const readingSection = z.object({
  directions: z.string(),
  passages: z.array(readingPassage),
});

export const testMeta = z.object({
  id: z.string(),
  title: z.string(),
});

export type ListeningSectionJson = z.infer<typeof listeningSection>;
export type StructureSectionJson = z.infer<typeof structureSection>;
export type ReadingSectionJson = z.infer<typeof readingSection>;
