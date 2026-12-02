import type { SectionKey } from "./types";

export const SECTION_INFO: Record<
  SectionKey,
  { title: string; short: string; timeLimitSec: number; timed: boolean; questionCount: number; blurb: string }
> = {
  listening: {
    title: "Listening Comprehension",
    short: "Listening",
    timeLimitSec: 35 * 60,
    timed: false,
    questionCount: 50,
    blurb: "Short dialogs, longer conversations and talks. Play each recording as often as you like.",
  },
  structure: {
    title: "Structure & Written Expression",
    short: "Structure",
    timeLimitSec: 25 * 60,
    timed: true,
    questionCount: 40,
    blurb: "Complete the sentences and spot the errors in written English.",
  },
  reading: {
    title: "Reading Comprehension",
    short: "Reading",
    timeLimitSec: 55 * 60,
    timed: true,
    questionCount: 50,
    blurb: "Five academic passages with ten questions each.",
  },
};

export function isSectionKey(v: unknown): v is SectionKey {
  return v === "listening" || v === "structure" || v === "reading";
}
