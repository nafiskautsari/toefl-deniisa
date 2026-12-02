"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Headphones, Play, Volume2 } from "lucide-react";
import { saveProgressAction } from "@/actions/attempt";
import { PART_LABELS } from "@/lib/content/build";
import type { PublicSection } from "@/lib/content/types";
import { buildListeningSteps, type ListeningStep } from "@/lib/listening/sequence";
import { cancelSpeech, isCancelled, isSpeechSupported, isUnavailable, speakLines, speechHelp } from "@/lib/tts/speaker";
import { formatClock } from "@/lib/format";
import { Button } from "../ui/Button";
import { OptionList } from "./OptionList";
import { QuestionNav } from "./QuestionNav";
import { TopBar } from "./TopBar";
import { useSectionClock } from "./useSectionClock";
import type { AnswerMap, Snapshot } from "./Runner";

type Token = { cancelled: boolean };
const noopSubscribe = () => () => {};

export function ListeningRunner({
  attemptId,
  section,
  answers,
  onAnswer,
  initialIndex,
  initialElapsed,
  paused,
  autoStart,
  onLeave,
  onFinish,
  snapshotRef,
}: {
  attemptId: string;
  section: PublicSection;
  answers: AnswerMap;
  onAnswer: (questionId: string, choice: string) => void;
  initialIndex: number;
  initialElapsed: number;
  paused: boolean;
  /** True right after the user pressed "Start section" (a click is needed before audio can play). */
  autoStart: boolean;
  onLeave: () => void;
  onFinish: (elapsedSec: number) => Promise<void>;
  snapshotRef: RefObject<Snapshot | null>;
}) {
  const qs = section.questions;
  const [started, setStarted] = useState(autoStart);
  const [qIndex, setQIndex] = useState(Math.min(initialIndex, qs.length - 1));
  const [step, setStep] = useState<ListeningStep | null>(null);
  const [windowLeft, setWindowLeft] = useState(0);
  const [audioError, setError] = useState<string | null>(null);
  const supported = useSyncExternalStore(noopSubscribe, isSpeechSupported, () => true);
  const error = supported
    ? audioError
    : "This browser can't play the listening audio. Please open the app in Google Chrome or Microsoft Edge.";
  const [finishing, setFinishing] = useState(false);
  const indexRef = useRef(qIndex);
  const skipRef = useRef<(() => void) | null>(null);

  const running = started && !paused && !finishing;
  const { elapsed, getElapsed } = useSectionClock({
    attemptId,
    sectionKey: "listening",
    initialElapsed,
    running,
    indexRef,
  });

  useEffect(() => {
    snapshotRef.current = { sectionKey: "listening", elapsedSec: Math.floor(getElapsed()), currentIndex: indexRef.current };
  });

  // The playback loop. Restarts from the current question whenever it is (re)started,
  // e.g. after "Cancel" in the Leave dialog — the current item plays again from its start.
  useEffect(() => {
    if (!running || !isSpeechSupported()) return;
    const token: Token = { cancelled: false };
    const steps = buildListeningSteps(section, indexRef.current);

    (async () => {
      for (const s of steps) {
        if (token.cancelled) return;
        if (s.questionIndex !== indexRef.current) {
          indexRef.current = s.questionIndex;
          setQIndex(s.questionIndex);
          void saveProgressAction(attemptId, { sectionKey: "listening", currentIndex: s.questionIndex });
        }
        setStep(s);
        if (s.kind === "speak") {
          try {
            await speakLines(s.lines);
          } catch (err) {
            if (isCancelled(err) || token.cancelled) return;
            setError(
              isUnavailable(err)
                ? speechHelp()
                : "The audio stopped unexpectedly. Press Leave test → Cancel to replay this item.",
            );
            return;
          }
        } else {
          const ok = await answerWindow(s.seconds, token, setWindowLeft, skipRef);
          if (!ok) return;
        }
      }
      if (token.cancelled) return;
      setFinishing(true);
      try {
        await onFinish(Math.floor(getElapsed()));
      } catch {
        setFinishing(false);
      }
    })();

    return () => {
      token.cancelled = true; // also ends a running answer window
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // Stop audio when leaving the page entirely.
  useEffect(() => () => cancelSpeech(), []);

  const q = qs[qIndex];
  const group = section.groups[q.groupId];
  const showOptions =
    step != null &&
    ((step.kind === "speak" && (step.role === "dialog" || step.role === "question")) || step.kind === "answer");
  const firstNo = qs.findIndex((x) => x.id === group.questionIds[0]) + 1;
  const lastNo = firstNo + group.questionIds.length - 1;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar
        title={section.title}
        progress={`Question ${qIndex + 1} of ${qs.length}`}
        timer={
          <div className="rounded-lg bg-pink-tint px-3 py-1 font-mono text-sm tabular-nums text-pink-strong" title="Time elapsed">
            {formatClock(elapsed)}
          </div>
        }
        onLeave={onLeave}
      />

      <div className="mx-auto grid w-full max-w-[90rem] flex-1 items-start gap-5 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <main className="flex min-h-[calc(100vh-7rem)] min-w-0 flex-col rounded-2xl border border-line p-6 md:p-8">
        <p className="mb-6 text-xs font-medium uppercase tracking-wider text-muted">{PART_LABELS[q.part as "A" | "B" | "C"]}</p>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : !started ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="rounded-full bg-pink-tint p-5 text-pink-strong">
              <Headphones size={40} />
            </div>
            <h2 className="mt-6 text-xl font-semibold">
              {initialIndex > 0 ? `Ready to continue from question ${qIndex + 1}?` : "Ready to start listening?"}
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted">
              {initialIndex > 0
                ? "The current recording will play again from its beginning."
                : "Make sure your sound is on. The recordings play only once."}
            </p>
            <Button size="lg" className="mt-6" onClick={() => setStarted(true)}>
              <Play size={18} /> {initialIndex > 0 ? "Resume" : "Start"}
            </Button>
          </div>
        ) : finishing ? (
          <p className="text-center text-muted">Finishing the section…</p>
        ) : (
          <>
            {step?.kind === "speak" && step.role === "directions" && (
              <div className="rounded-2xl border border-line bg-pink-soft/40 p-6">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Volume2 size={18} className="text-pink-strong" /> Directions
                </h2>
                <p className="mt-3 leading-relaxed text-ink/90">{section.directions[q.part]}</p>
              </div>
            )}

            {step?.kind === "speak" && (step.role === "intro" || step.role === "script") && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <div className="animate-pulse rounded-full bg-pink-tint p-5 text-pink-strong">
                  <Headphones size={40} />
                </div>
                <p className="mt-6 text-lg font-semibold">
                  Questions {firstNo}–{lastNo}
                </p>
                <p className="mt-1 text-muted">{q.part === "B" ? "Listen to the conversation." : "Listen to the talk."}</p>
              </div>
            )}

            {showOptions && (
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <p className="text-lg font-semibold">Question {qIndex + 1}</p>
                  <ListeningStatus step={step!} />
                </div>
                <OptionList options={q.options} selected={answers[q.id]?.choice} onSelect={(l) => onAnswer(q.id, l)} />
                {step?.kind === "answer" && (
                  <div className="mt-6">
                    <div className="h-1.5 overflow-hidden rounded-full bg-pink-tint">
                      <div
                        className="h-full bg-pink-accent transition-[width] duration-200 ease-linear"
                        style={{ width: `${(windowLeft / step.seconds) * 100}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm text-muted">
                      <span>{Math.ceil(windowLeft)} seconds to answer</span>
                      <Button size="sm" variant="secondary" onClick={() => skipRef.current?.()}>
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
        </main>
        <QuestionNav
          section={section}
          answers={answers}
          current={qIndex}
          footer={
            <p className="text-[11px] leading-snug text-muted">
              Listening is paced by the audio, so you can&apos;t jump between questions.
            </p>
          }
        />
      </div>
    </div>
  );
}

function ListeningStatus({ step }: { step: ListeningStep }) {
  if (step.kind === "answer") return <span className="text-sm font-medium text-pink-strong">Choose your answer</span>;
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted">
      <Volume2 size={16} className="animate-pulse text-pink-strong" /> Listen…
    </span>
  );
}

/** Wait for the answer window. Resolves true when time is up or "Next" is pressed, false if cancelled. */
function answerWindow(
  seconds: number,
  token: Token,
  setLeft: (n: number) => void,
  skipRef: RefObject<(() => void) | null>,
): Promise<boolean> {
  return new Promise((resolve) => {
    const end = performance.now() + seconds * 1000;
    setLeft(seconds);
    const done = () => {
      clearInterval(t);
      skipRef.current = null;
      resolve(!token.cancelled);
    };
    const t = setInterval(() => {
      if (token.cancelled) return done();
      const left = (end - performance.now()) / 1000;
      setLeft(Math.max(0, left));
      if (left <= 0) done();
    }, 100);
    skipRef.current = done;
  });
}
