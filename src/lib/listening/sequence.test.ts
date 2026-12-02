import { describe, expect, it } from "vitest";
import { buildTest, toPublicSection } from "../content/build";
import { buildListeningSteps } from "./sequence";

const opts = ["one", "two", "three", "four"];
const q = (id: string) => ({ id, spokenQuestion: `Q ${id}?`, options: opts, answer: "A", explanation: "x" });

const test = buildTest({
  meta: { id: "t", title: "T" },
  listening: {
    directions: { A: "Directions A", B: "Directions B", C: "Directions C" },
    groups: [
      { id: "a1", part: "A", script: [{ speaker: "man", text: "Hi" }, { speaker: "woman", text: "Hello" }], questions: [q("a1")] },
      { id: "a2", part: "A", script: [{ speaker: "woman", text: "Ok" }], questions: [q("a2")] },
      { id: "b1", part: "B", intro: "Listen to a conversation.", script: [{ speaker: "man", text: "Long" }], questions: [q("b1-1"), q("b1-2")] },
    ],
  },
  structure: { directions: { structure: "s", written: "w" }, structure: [], written: [] },
  reading: { directions: "r", passages: [] },
});
const section = toPublicSection(test.sections.listening);

describe("buildListeningSteps", () => {
  it("plays directions, dialogs, intros, scripts and questions in order", () => {
    const roles = buildListeningSteps(section).map((s) => (s.kind === "speak" ? s.role : "answer"));
    expect(roles).toEqual([
      "directions", "dialog", "question", "answer",
      "dialog", "question", "answer",
      "directions", "intro", "script", "question", "answer",
      "question", "answer",
    ]);
  });

  it("replays the conversation when resuming in the middle of a group", () => {
    const steps = buildListeningSteps(section, 3);
    const roles = steps.map((s) => (s.kind === "speak" ? s.role : "answer"));
    expect(roles).toEqual(["intro", "script", "question", "answer"]);
    expect(steps.every((s) => s.questionIndex === 3)).toBe(true);
  });

  it("gives each answer window 12 seconds", () => {
    const answers = buildListeningSteps(section).filter((s) => s.kind === "answer");
    expect(answers).toHaveLength(4);
    for (const a of answers) if (a.kind === "answer") expect(a.seconds).toBe(12);
  });

  it("does not leak the answer key to the public section", () => {
    expect(section.questions[0]).not.toHaveProperty("answer");
    expect(section.questions[0]).not.toHaveProperty("explanation");
  });
});
