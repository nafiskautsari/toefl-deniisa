import {
  LETTERS,
  listeningSection,
  readingSection,
  structureSection,
  testMeta,
  type Letter,
} from "./schema";
import { SECTION_INFO } from "./sections";
import type { Group, PublicSection, Question, SectionContent, TestContent, WeSegment } from "./types";

export const PART_LABELS = {
  A: "Part A · Short dialogs",
  B: "Part B · Long conversations",
  C: "Part C · Talks",
  structure: "Structure",
  written: "Written Expression",
} as const;

export interface RawTestFiles {
  meta: unknown;
  listening: unknown;
  structure: unknown;
  reading: unknown;
}

/** Parse + normalise raw JSON into the shape the app uses. Throws on invalid content. */
export function buildTest(raw: RawTestFiles): TestContent {
  const meta = testMeta.parse(raw.meta);
  const l = listeningSection.parse(raw.listening);
  const s = structureSection.parse(raw.structure);
  const r = readingSection.parse(raw.reading);

  /* ---- Listening ---- */
  const lQuestions: Question[] = [];
  const lGroups: Record<string, Group> = {};
  for (const g of l.groups) {
    lGroups[g.id] = {
      id: g.id,
      section: "listening",
      part: g.part,
      intro: g.intro,
      script: g.script,
      questionIds: g.questions.map((q) => q.id),
    };
    for (const q of g.questions) {
      lQuestions.push({
        id: q.id,
        section: "listening",
        part: g.part,
        index: lQuestions.length,
        groupId: g.id,
        spokenQuestion: q.spokenQuestion,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        breakdownKey: g.part,
      });
    }
  }

  /* ---- Structure & Written Expression ---- */
  const sQuestions: Question[] = [];
  const sGroups: Record<string, Group> = {
    structure: { id: "structure", section: "structure", part: "structure", questionIds: [] },
    written: { id: "written", section: "structure", part: "written", questionIds: [] },
  };
  for (const q of s.structure) {
    sGroups.structure.questionIds.push(q.id);
    sQuestions.push({
      id: q.id,
      section: "structure",
      part: "structure",
      index: sQuestions.length,
      groupId: "structure",
      stem: q.stem,
      options: q.options,
      answer: q.answer,
      explanation: q.explanation,
      breakdownKey: "structure",
    });
  }
  for (const q of s.written) {
    const segments = parseUnderlined(q.sentence, q.id);
    const labelled = segments.filter((seg) => seg.label);
    sGroups.written.questionIds.push(q.id);
    sQuestions.push({
      id: q.id,
      section: "structure",
      part: "written",
      index: sQuestions.length,
      groupId: "written",
      segments,
      options: labelled.map((seg) => seg.text),
      correctedSentence: q.correctedSentence,
      answer: q.answer,
      explanation: q.explanation,
      breakdownKey: "written",
    });
  }

  /* ---- Reading ---- */
  const rQuestions: Question[] = [];
  const rGroups: Record<string, Group> = {};
  r.passages.forEach((p) => {
    rGroups[p.id] = {
      id: p.id,
      section: "reading",
      part: "reading",
      title: p.title,
      paragraphs: p.paragraphs,
      questionIds: p.questions.map((q) => q.id),
    };
    for (const q of p.questions) {
      rQuestions.push({
        id: q.id,
        section: "reading",
        part: "reading",
        index: rQuestions.length,
        groupId: p.id,
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        breakdownKey: p.id,
      });
    }
  });

  const all = [...lQuestions, ...sQuestions, ...rQuestions];
  const seen = new Set<string>();
  for (const q of all) {
    if (seen.has(q.id)) throw new Error(`Duplicate question id: ${q.id}`);
    seen.add(q.id);
  }

  const section = (
    key: "listening" | "structure" | "reading",
    questions: Question[],
    groups: Record<string, Group>,
    directions: SectionContent["directions"],
    breakdown: SectionContent["breakdown"],
  ): SectionContent => ({
    key,
    title: SECTION_INFO[key].title,
    timeLimitSec: SECTION_INFO[key].timeLimitSec,
    timed: SECTION_INFO[key].timed,
    directions,
    questions,
    groups,
    breakdown,
  });

  return {
    id: meta.id,
    title: meta.title,
    sections: {
      listening: section("listening", lQuestions, lGroups, l.directions, [
        { key: "A", label: PART_LABELS.A },
        { key: "B", label: PART_LABELS.B },
        { key: "C", label: PART_LABELS.C },
      ]),
      structure: section("structure", sQuestions, sGroups, s.directions, [
        { key: "structure", label: PART_LABELS.structure },
        { key: "written", label: PART_LABELS.written },
      ]),
      reading: section(
        "reading",
        rQuestions,
        rGroups,
        { general: r.directions },
        r.passages.map((p, i) => ({ key: p.id, label: `Passage ${i + 1} · ${p.title}` })),
      ),
    },
  };
}

/** "Each of the [planet] in our [solar system] ..." → segments, brackets labelled A–D in order. */
export function parseUnderlined(sentence: string, id = "?"): WeSegment[] {
  const segments: WeSegment[] = [];
  const re = /\[([^\]]+)\]/g;
  let last = 0;
  let n = 0;
  for (let m = re.exec(sentence); m; m = re.exec(sentence)) {
    if (m.index > last) segments.push({ text: sentence.slice(last, m.index) });
    if (n >= 4) throw new Error(`Written Expression ${id}: more than four [underlined] parts`);
    segments.push({ text: m[1], label: LETTERS[n++] });
    last = m.index + m[0].length;
  }
  if (last < sentence.length) segments.push({ text: sentence.slice(last) });
  if (n !== 4) throw new Error(`Written Expression ${id}: needs exactly four [underlined] parts (found ${n})`);
  return segments;
}

/** Strip the answer key before sending a section to the client-side runner. */
export function toPublicSection(s: SectionContent): PublicSection {
  return {
    ...s,
    questions: s.questions.map((q) => {
      const pub: Partial<Question> = { ...q };
      delete pub.answer;
      delete pub.explanation;
      delete pub.correctedSentence;
      return pub as PublicSection["questions"][number];
    }),
  };
}

export function letterIndex(l: Letter): number {
  return LETTERS.indexOf(l);
}
