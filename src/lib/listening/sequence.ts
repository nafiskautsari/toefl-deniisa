import type { ScriptLine } from "../content/schema";
import type { PartKey, PublicSection } from "../content/types";

export const ANSWER_WINDOW_SEC = 12;

export type ListeningStep =
  | {
      kind: "speak";
      /** What is being played — decides what the screen shows. */
      role: "directions" | "dialog" | "intro" | "script" | "question";
      lines: ScriptLine[];
      questionIndex: number;
      part: PartKey;
    }
  | { kind: "answer"; questionIndex: number; part: PartKey; seconds: number };

/**
 * Build the playback sequence from `startIndex` to the end of the section.
 *
 * - Part directions play before the first question of each part.
 * - Part A: dialog → spoken question → answer window.
 * - Parts B/C: intro + full script before the group's first question, then for each
 *   question: spoken question → answer window.
 * - When resuming in the middle of a B/C group, the script is played again so the
 *   remaining questions still make sense.
 */
export function buildListeningSteps(section: PublicSection, startIndex = 0): ListeningStep[] {
  const steps: ListeningStep[] = [];
  const qs = section.questions;
  for (let i = Math.max(0, startIndex); i < qs.length; i++) {
    const q = qs[i];
    const group = section.groups[q.groupId];
    const part = q.part;
    const firstInPart = i === 0 || qs[i - 1].part !== part;
    const firstInGroup = group.questionIds[0] === q.id;

    if (firstInPart) {
      const text = section.directions[part];
      if (text) steps.push({ kind: "speak", role: "directions", lines: [{ speaker: "narrator", text }], questionIndex: i, part });
    }

    if (part === "A") {
      steps.push({ kind: "speak", role: "dialog", lines: group.script ?? [], questionIndex: i, part });
    } else if (firstInGroup || i === startIndex) {
      if (group.intro) {
        steps.push({ kind: "speak", role: "intro", lines: [{ speaker: "narrator", text: group.intro }], questionIndex: i, part });
      }
      steps.push({ kind: "speak", role: "script", lines: group.script ?? [], questionIndex: i, part });
    }

    steps.push({
      kind: "speak",
      role: "question",
      lines: [{ speaker: "narrator", text: q.spokenQuestion ?? "" }],
      questionIndex: i,
      part,
    });
    steps.push({ kind: "answer", questionIndex: i, part, seconds: ANSWER_WINDOW_SEC });
  }
  return steps;
}
