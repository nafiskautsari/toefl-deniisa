import type { Letter, ScriptLine } from "./schema";

export type SectionKey = "listening" | "structure" | "reading";
export const SECTION_ORDER: SectionKey[] = ["listening", "structure", "reading"];

export type PartKey = "A" | "B" | "C" | "structure" | "written" | "reading";

export interface WeSegment {
  text: string;
  label?: Letter;
}

export interface Question {
  id: string;
  section: SectionKey;
  part: PartKey;
  /** 0-based index within its section. */
  index: number;
  groupId: string;
  /** Structure / reading stem. */
  stem?: string;
  /** Listening: question read by the narrator. */
  spokenQuestion?: string;
  /** Always 4 options (A–D). For Written Expression these are the underlined segments. */
  options: string[];
  /** Written Expression only. */
  segments?: WeSegment[];
  correctedSentence?: string;
  answer: Letter;
  explanation: string;
  /** Used for the results breakdown (part, or passage for reading). */
  breakdownKey: string;
}

export interface Group {
  id: string;
  section: SectionKey;
  part: PartKey;
  title?: string;
  intro?: string;
  script?: ScriptLine[];
  paragraphs?: string[];
  questionIds: string[];
}

export interface SectionContent {
  key: SectionKey;
  title: string;
  /** Hard limit for timed sections. Listening is audio-paced; this is only the nominal time. */
  timeLimitSec: number;
  timed: boolean;
  directions: Partial<Record<PartKey, string>> & { general?: string };
  questions: Question[];
  groups: Record<string, Group>;
  breakdown: { key: string; label: string }[];
}

export interface TestContent {
  id: string;
  title: string;
  sections: Record<SectionKey, SectionContent>;
}

/** Question data that is safe to send to the test runner (no answer key). */
export type PublicQuestion = Omit<Question, "answer" | "explanation" | "correctedSentence">;
export interface PublicSection extends Omit<SectionContent, "questions"> {
  questions: PublicQuestion[];
}
