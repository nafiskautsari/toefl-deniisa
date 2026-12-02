"use client";

import { Fragment, useEffect, useRef, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { saveProgressAction } from "@/actions/attempt";
import { PART_LABELS } from "@/lib/content/build";
import { LETTERS } from "@/lib/content/schema";
import type { ScriptLine } from "@/lib/content/schema";
import type { Group, PublicQuestion, PublicSection } from "@/lib/content/types";
import { formatClock } from "@/lib/format";
import { AudioPlayer } from "./AudioPlayer";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { OptionList } from "./OptionList";
import { QuestionNav } from "./QuestionNav";
import { Countdown, TopBar } from "./TopBar";
import { useSectionClock } from "./useSectionClock";
import type { AnswerMap, Snapshot } from "./Runner";

export function QuestionRunner({
  attemptId,
  section,
  answers,
  onAnswer,
  onFlag,
  initialIndex,
  initialElapsed,
  paused,
  onLeave,
  onFinish,
  snapshotRef,
}: {
  attemptId: string;
  section: PublicSection;
  answers: AnswerMap;
  onAnswer: (questionId: string, choice: string) => void;
  onFlag: (questionId: string, flagged: boolean) => void;
  initialIndex: number;
  initialElapsed: number;
  paused: boolean;
  onLeave: () => void;
  onFinish: (elapsedSec: number) => Promise<void>;
  snapshotRef: RefObject<Snapshot | null>;
}) {
  const qs = section.questions;
  const [index, setIndex] = useState(Math.min(initialIndex, qs.length - 1));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const indexRef = useRef(index);
  const finishedRef = useRef(false);

  const { elapsed, getElapsed } = useSectionClock({
    attemptId,
    sectionKey: section.key,
    initialElapsed,
    running: !paused && !finishing,
    indexRef,
  });
  // Timed sections count down; untimed ones (Listening practice) just show the time spent.
  const remaining = section.timed ? section.timeLimitSec - elapsed : Infinity;

  // Keep the snapshot fresh for "Save & leave".
  useEffect(() => {
    snapshotRef.current = { sectionKey: section.key, elapsedSec: Math.floor(getElapsed()), currentIndex: index };
  });

  // Persist position when it changes.
  useEffect(() => {
    indexRef.current = index;
    void saveProgressAction(attemptId, { sectionKey: section.key, currentIndex: index });
  }, [index, attemptId, section.key]);

  const finish = async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinishing(true);
    setConfirmOpen(false);
    try {
      const spent = Math.floor(getElapsed());
      await onFinish(section.timed ? Math.min(section.timeLimitSec, spent) : spent);
    } catch {
      finishedRef.current = false;
      setFinishing(false);
    }
  };

  // Time's up → finish automatically.
  useEffect(() => {
    if (remaining <= 0 && !finishedRef.current) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  const q = qs[index];
  const a = answers[q.id];
  const go = (i: number) => setIndex(Math.max(0, Math.min(qs.length - 1, i)));

  // Keyboard: A–D to answer, ←/→ to move.
  useEffect(() => {
    if (paused || confirmOpen || finishing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if ((LETTERS as readonly string[]).includes(k)) onAnswer(q.id, k);
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const unanswered = qs.filter((x) => !answers[x.id]?.choice).length;
  const flagged = qs.filter((x) => answers[x.id]?.flagged).length;

  const group = section.groups[q.groupId];
  const passageNo = section.key === "reading" ? Object.keys(section.groups).indexOf(q.groupId) + 1 : 0;
  const partLabel =
    section.key === "reading"
      ? `Passage ${passageNo} of ${Object.keys(section.groups).length}`
      : PART_LABELS[q.part as keyof typeof PART_LABELS];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar
        title={section.title}
        progress={`Question ${index + 1} of ${qs.length}`}
        timer={
          section.timed ? (
            <Countdown remaining={remaining} />
          ) : (
            <div className="rounded-lg bg-pink-tint px-3 py-1 font-mono text-sm tabular-nums text-pink-strong" title="Time spent">
              {formatClock(elapsed)}
            </div>
          )
        }
        onLeave={onLeave}
      />

      <div className="mx-auto grid w-full max-w-[90rem] flex-1 items-start gap-5 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <main className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">{partLabel}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onFlag(q.id, !a?.flagged)}
              className={a?.flagged ? "text-amber-600 hover:text-amber-700" : ""}
            >
              <Flag size={15} className={a?.flagged ? "fill-amber-400" : ""} />{" "}
              {a?.flagged ? "Flagged for review" : "Flag for review"}
            </Button>
          </div>

          {section.key === "reading" ? (
            <div className="flex flex-col gap-5">
              <article className="rounded-2xl border border-line bg-pink-soft/40 px-6 py-5">
                <h2 className="mb-3 text-base font-semibold">{group.title}</h2>
                {group.paragraphs?.map((p, i) => (
                  <p key={i} className="mb-3 font-serif text-[15px] leading-7 text-ink last:mb-0">
                    <span className="mr-2 select-none text-xs font-sans font-semibold text-pink-strong">{i + 1}</span>
                    {p}
                  </p>
                ))}
              </article>
              <div className="rounded-2xl border border-line p-6">
                <QuestionBody q={q} number={index + 1} />
                <div className="mt-5">
                  <OptionList options={q.options} selected={a?.choice} onSelect={(l) => onAnswer(q.id, l)} />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-line p-6 md:p-8">
              <QuestionBody q={q} number={index + 1} group={group} />
              <div className="mt-6">
                <OptionList options={q.options} selected={a?.choice} onSelect={(l) => onAnswer(q.id, l)} />
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-center gap-3">
            <Button variant="secondary" onClick={() => go(index - 1)} disabled={index === 0}>
              <ChevronLeft size={16} /> Previous
            </Button>
            {index < qs.length - 1 ? (
              <Button onClick={() => go(index + 1)}>
                Next <ChevronRight size={16} />
              </Button>
            ) : (
              <Button onClick={() => setConfirmOpen(true)} disabled={finishing}>
                Finish section
              </Button>
            )}
          </div>
        </main>

        <QuestionNav
          section={section}
          answers={answers}
          current={index}
          onJump={go}
          footer={
            <Button className="w-full" variant="secondary" onClick={() => setConfirmOpen(true)} disabled={finishing}>
              Finish section
            </Button>
          }
        />
      </div>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Finish this section?">
        <p>
          {unanswered === 0
            ? "You have answered every question."
            : `You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}.`}
          {flagged > 0 && ` ${flagged} question${flagged === 1 ? " is" : "s are"} flagged for review.`}
        </p>
        <p className="mt-2">Once you finish, you can&apos;t come back to this section.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Keep working
          </Button>
          <Button onClick={finish} disabled={finishing}>
            {finishing ? "Finishing…" : "Finish section"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function QuestionBody({ q, number, group }: { q: PublicQuestion; number: number; group?: Group }) {
  if (q.section === "listening" && group) {
    const lines: ScriptLine[] = [
      ...(group.part !== "A" && group.intro ? [{ speaker: "narrator" as const, text: group.intro }] : []),
      ...(group.script ?? []),
      { speaker: "narrator" as const, text: q.spokenQuestion ?? "" },
    ];
    const label =
      group.part === "A" ? "Dialog and question" : `${group.part === "B" ? "Conversation" : "Talk"} and question ${number}`;
    return (
      <div>
        <p className="mb-3 text-sm text-muted">{number}. Listen, then choose the best answer.</p>
        <AudioPlayer key={q.id} lines={lines} label={label} />
      </div>
    );
  }
  if (q.part === "written" && q.segments) {
    return (
      <div>
        <p className="mb-3 text-sm text-muted">{number}. Which underlined part must be changed?</p>
        <p className="text-[19px] leading-[3.2rem] text-ink">
          {q.segments.map((seg, i) =>
            seg.label ? (
              <span key={i} className="relative inline-block">
                <span className="we-seg">{seg.text}</span>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs font-semibold text-pink-strong">
                  {seg.label}
                </span>
              </span>
            ) : (
              <Fragment key={i}>{seg.text}</Fragment>
            ),
          )}
        </p>
      </div>
    );
  }
  if (q.part === "structure" && q.stem) {
    const [before, after] = q.stem.split("____");
    return (
      <p className="text-[19px] leading-9 text-ink">
        <span className="mr-2 text-sm text-muted">{number}.</span>
        {before}
        <span className="mx-1 inline-block w-24 border-b-2 border-ink/60 align-baseline" aria-label="blank" />
        {after}
      </p>
    );
  }
  return (
    <p className="text-[17px] font-medium leading-8 text-ink">
      <span className="mr-2 text-sm font-normal text-muted">{number}.</span>
      {q.stem}
    </p>
  );
}
