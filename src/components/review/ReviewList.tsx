"use client";

import { Fragment, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Check, Flag, Play, Square, X } from "lucide-react";
import { PART_LABELS } from "@/lib/content/build";
import { LETTERS, type ScriptLine } from "@/lib/content/schema";
import type { Group, Question, SectionContent } from "@/lib/content/types";
import { cancelSpeech, isSpeechSupported, speakLines } from "@/lib/tts/speaker";

type Answers = Record<string, { choice: string | null; flagged: boolean }>;
type Filter = "all" | "wrong" | "flagged" | "unanswered";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "wrong", label: "Wrong" },
  { key: "flagged", label: "Flagged" },
  { key: "unanswered", label: "Unanswered" },
];

export function ReviewList({ sections, answers }: { sections: SectionContent[]; answers: Answers }) {
  const [sectionKey, setSectionKey] = useState(sections[0].key);
  const [filter, setFilter] = useState<Filter>("all");
  const section = sections.find((s) => s.key === sectionKey)!;

  useEffect(() => () => cancelSpeech(), []);

  const matches = (q: Question, f: Filter) => {
    const a = answers[q.id];
    if (f === "wrong") return a?.choice !== q.answer; // includes unanswered
    if (f === "flagged") return !!a?.flagged;
    if (f === "unanswered") return !a?.choice;
    return true;
  };

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, section.questions.filter((q) => matches(q, f.key)).length])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [section, answers],
  ) as Record<Filter, number>;

  // Group visible questions by their group (dialog, conversation, passage…), keeping order.
  const grouped = useMemo(() => {
    const out: { group: Group; questions: Question[] }[] = [];
    for (const q of section.questions) {
      if (!matches(q, filter)) continue;
      const last = out[out.length - 1];
      if (last && last.group.id === q.groupId) last.questions.push(q);
      else out.push({ group: section.groups[q.groupId], questions: [q] });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, filter, answers]);

  return (
    <div className="mt-8">
      {sections.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {sections.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSectionKey(s.key)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                s.key === sectionKey ? "bg-pink-accent text-white" : "bg-white text-ink border border-line hover:border-pink-accent"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}
      <div className="sticky top-0 z-10 -mx-2 mb-6 flex flex-wrap gap-2 bg-white/90 px-2 py-3 backdrop-blur">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3.5 py-1.5 text-sm transition-colors cursor-pointer ${
              filter === f.key ? "bg-pink-tint font-medium text-pink-strong" : "text-muted hover:bg-pink-soft"
            }`}
          >
            {f.label} <span className="tabular-nums opacity-70">({counts[f.key]})</span>
          </button>
        ))}
      </div>

      {grouped.length === 0 && <p className="py-12 text-center text-muted">Nothing here — nice!</p>}

      <div className="space-y-8">
        {grouped.map(({ group, questions }) => (
          <GroupBlock key={`${group.id}-${questions[0].id}`} section={section} group={group}>
            {questions.map((q) => (
              <QuestionCard key={q.id} q={q} answer={answers[q.id]} group={group} />
            ))}
          </GroupBlock>
        ))}
      </div>
    </div>
  );
}

function GroupBlock({ section, group, children }: { section: SectionContent; group: Group; children: React.ReactNode }) {
  if (section.key === "reading") {
    const no = Object.keys(section.groups).indexOf(group.id) + 1;
    return (
      <section className="rounded-2xl border border-line bg-white">
        <details className="group border-b border-line">
          <summary className="cursor-pointer list-none px-6 py-4 font-semibold">
            Passage {no}: {group.title}
            <span className="ml-2 text-sm font-normal text-muted group-open:hidden">· show passage</span>
            <span className="ml-2 hidden text-sm font-normal text-muted group-open:inline">· hide passage</span>
          </summary>
          <div className="max-h-[28rem] overflow-y-auto bg-pink-soft/40 px-6 py-4">
            {group.paragraphs?.map((p, i) => (
              <p key={i} className="mb-3 font-serif leading-7">
                <span className="mr-2 text-xs font-sans font-semibold text-pink-strong">{i + 1}</span>
                {p}
              </p>
            ))}
          </div>
        </details>
        <div className="divide-y divide-line">{children}</div>
      </section>
    );
  }
  if (section.key === "listening" && group.part !== "A") {
    return (
      <section className="rounded-2xl border border-line bg-white">
        <div className="border-b border-line px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <p className="font-semibold">{PART_LABELS[group.part as "B" | "C"]}</p>
            <ReplayButton lines={[...(group.intro ? [{ speaker: "narrator" as const, text: group.intro }] : []), ...(group.script ?? [])]} />
          </div>
          <Transcript lines={group.script ?? []} collapsible />
        </div>
        <div className="divide-y divide-line">{children}</div>
      </section>
    );
  }
  return <section className="divide-y divide-line rounded-2xl border border-line bg-white">{children}</section>;
}

function QuestionCard({ q, answer, group }: { q: Question; answer?: { choice: string | null; flagged: boolean }; group: Group }) {
  const choice = answer?.choice ?? null;
  const correct = choice === q.answer;
  const number = q.index + 1;

  return (
    <div className="px-6 py-5">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Question {number}</span>
        {choice == null ? (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted">Not answered</span>
        ) : correct ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
            <Check size={12} /> Correct
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700">
            <X size={12} /> Incorrect
          </span>
        )}
        {answer?.flagged && (
          <span className="inline-flex items-center gap-1 text-xs text-amber-600">
            <Flag size={12} className="fill-amber-400" /> flagged
          </span>
        )}
      </div>

      {q.part === "A" && (
        <div className="mb-3 flex items-start justify-between gap-4">
          <Transcript lines={group.script ?? []} />
          <ReplayButton lines={[...(group.script ?? []), { speaker: "narrator", text: q.spokenQuestion ?? "" }]} />
        </div>
      )}

      {q.spokenQuestion && <p className="mb-3 font-medium">{q.spokenQuestion}</p>}
      {q.part === "structure" && <p className="mb-3 text-[16px] leading-8">{q.stem?.replace("____", "_______")}</p>}
      {q.part === "reading" && <p className="mb-3 font-medium">{q.stem}</p>}
      {q.part === "written" && q.segments && (
        <p className="mb-5 text-[16px] leading-10">
          {q.segments.map((seg, i) =>
            seg.label ? (
              <span key={i} className="relative inline-block">
                <span className={`we-seg ${seg.label === q.answer ? "rounded bg-red-50 px-0.5 text-red-700" : ""}`}>{seg.text}</span>
                <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-muted">{seg.label}</span>
              </span>
            ) : (
              <Fragment key={i}>{seg.text}</Fragment>
            ),
          )}
        </p>
      )}

      <ul className="space-y-1.5">
        {q.options.map((opt, i) => {
          const l = LETTERS[i];
          const isAnswer = l === q.answer;
          const isMine = l === choice;
          return (
            <li
              key={l}
              className={`flex items-start gap-3 rounded-lg px-3 py-2 text-sm ${
                isAnswer ? "bg-emerald-50 text-emerald-900" : isMine ? "bg-red-50 text-red-900" : "text-ink/80"
              }`}
            >
              <span className="w-4 shrink-0 font-semibold">{l}</span>
              <span className="flex-1">{opt}</span>
              {isAnswer && <span className="shrink-0 text-xs font-medium text-emerald-700">correct answer</span>}
              {isMine && !isAnswer && <span className="shrink-0 text-xs font-medium text-red-700">your answer</span>}
            </li>
          );
        })}
      </ul>

      {q.correctedSentence && (
        <p className="mt-4 text-sm">
          <span className="font-medium text-emerald-700">Correct sentence: </span>
          {q.correctedSentence}
        </p>
      )}
      <p className="mt-3 rounded-lg bg-pink-soft px-3 py-2.5 text-sm leading-relaxed text-ink/90">
        <span className="font-medium text-pink-strong">Why: </span>
        {q.explanation}
      </p>
    </div>
  );
}

const SPEAKER_LABEL = { man: "Man", woman: "Woman", narrator: "Narrator" } as const;

function Transcript({ lines, collapsible = false }: { lines: ScriptLine[]; collapsible?: boolean }) {
  const body = (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((l, i) => (
        <p key={i}>
          <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-pink-strong">{SPEAKER_LABEL[l.speaker]}</span>
          {l.text}
        </p>
      ))}
    </div>
  );
  if (!collapsible) return <div className="rounded-lg bg-gray-50 px-3 py-2.5">{body}</div>;
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm text-muted hover:text-pink-strong">Show transcript</summary>
      <div className="mt-3 rounded-lg bg-gray-50 px-4 py-3">{body}</div>
    </details>
  );
}

let stopCurrent: (() => void) | null = null;
const noopSubscribe = () => () => {};

function ReplayButton({ lines }: { lines: ScriptLine[] }) {
  const [playing, setPlaying] = useState(false);
  const supported = useSyncExternalStore(noopSubscribe, isSpeechSupported, () => false);
  if (!supported) return null;
  const play = async () => {
    stopCurrent?.();
    setPlaying(true);
    stopCurrent = () => {
      cancelSpeech();
      setPlaying(false);
    };
    try {
      await speakLines(lines);
    } catch {
      /* cancelled */
    }
    setPlaying(false);
  };
  return (
    <button
      type="button"
      onClick={playing ? () => stopCurrent?.() : play}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-pink-accent hover:text-pink-strong cursor-pointer"
    >
      {playing ? <Square size={12} /> : <Play size={12} />} {playing ? "Stop" : "Replay audio"}
    </button>
  );
}
