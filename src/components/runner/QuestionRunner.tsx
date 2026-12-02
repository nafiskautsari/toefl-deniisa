"use client";

import { Fragment, useEffect, useRef, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Flag, LayoutGrid } from "lucide-react";
import { saveProgressAction } from "@/actions/attempt";
import { PART_LABELS } from "@/lib/content/build";
import { LETTERS } from "@/lib/content/schema";
import type { PublicQuestion, PublicSection } from "@/lib/content/types";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { OptionList } from "./OptionList";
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
  const [navOpen, setNavOpen] = useState(false);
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
  const remaining = section.timeLimitSec - elapsed;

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
      await onFinish(Math.min(section.timeLimitSec, Math.floor(getElapsed())));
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
      : PART_LABELS[q.part as "structure" | "written"];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar
        title={section.title}
        progress={`Question ${index + 1} of ${qs.length}`}
        timer={<Countdown remaining={remaining} />}
        onLeave={onLeave}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-6">
        <p className="mb-4 text-xs font-medium uppercase tracking-wider text-muted">{partLabel}</p>

        {section.key === "reading" ? (
          <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <article className="max-h-[calc(100vh-14rem)] overflow-y-auto rounded-2xl border border-line bg-pink-soft/40 p-6">
              <h2 className="mb-4 text-lg font-semibold">{group.title}</h2>
              {group.paragraphs?.map((p, i) => (
                <p key={i} className="mb-4 font-serif text-[16.5px] leading-8 text-ink">
                  <span className="mr-2 select-none text-xs font-sans font-semibold text-pink-strong">{i + 1}</span>
                  {p}
                </p>
              ))}
            </article>
            <div>
              <QuestionBody q={q} number={index + 1} />
              <div className="mt-5">
                <OptionList options={q.options} selected={a?.choice} onSelect={(l) => onAnswer(q.id, l)} />
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl flex-1">
            <QuestionBody q={q} number={index + 1} />
            <div className="mt-6">
              <OptionList options={q.options} selected={a?.choice} onSelect={(l) => onAnswer(q.id, l)} />
            </div>
          </div>
        )}
      </div>

      {navOpen && (
        <div className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-10 gap-2 px-5 py-4 sm:grid-cols-[repeat(20,minmax(0,1fr))]">
            {qs.map((x, i) => {
              const ans = answers[x.id];
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => go(i)}
                  className={`relative h-9 rounded-lg border text-sm tabular-nums transition-colors cursor-pointer ${
                    i === index
                      ? "border-pink-accent ring-2 ring-pink-accent/40"
                      : ans?.choice
                        ? "border-pink-tint bg-pink-tint text-pink-strong"
                        : "border-line text-muted hover:border-pink-accent/60"
                  }`}
                  title={ans?.flagged ? "Flagged" : ans?.choice ? "Answered" : "Not answered"}
                >
                  {i + 1}
                  {ans?.flagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <footer className="sticky bottom-0 border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-5 py-3">
          <Button variant="secondary" onClick={() => go(index - 1)} disabled={index === 0}>
            <ChevronLeft size={16} /> Back
          </Button>
          <Button variant="ghost" onClick={() => setNavOpen((v) => !v)}>
            <LayoutGrid size={16} /> {navOpen ? "Hide" : "All questions"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => onFlag(q.id, !a?.flagged)}
            className={a?.flagged ? "text-amber-600 hover:text-amber-700" : ""}
          >
            <Flag size={16} className={a?.flagged ? "fill-amber-400" : ""} /> {a?.flagged ? "Flagged" : "Flag"}
          </Button>
          <div className="flex-1" />
          <Button variant="ghost" onClick={() => setConfirmOpen(true)} disabled={finishing}>
            Finish section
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
      </footer>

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

function QuestionBody({ q, number }: { q: PublicQuestion; number: number }) {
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
