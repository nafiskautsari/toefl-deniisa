"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Headphones } from "lucide-react";
import {
  beginSectionAction,
  continueAfterBreakAction,
  discardAttemptAction,
  finishSectionAction,
  saveAndLeaveAction,
  saveAnswerAction,
  setFlagAction,
} from "@/actions/attempt";
import type { AttemptState } from "@/lib/attempts";
import { PART_LABELS } from "@/lib/content/build";
import { SECTION_INFO } from "@/lib/content/sections";
import type { PublicSection, SectionKey } from "@/lib/content/types";
import { cancelSpeech } from "@/lib/tts/speaker";
import { Button } from "../ui/Button";
import { Heart } from "../ui/Heart";
import { LeaveDialog } from "./LeaveDialog";
import { ListeningRunner } from "./ListeningRunner";
import { QuestionRunner } from "./QuestionRunner";
import { TopBar } from "./TopBar";

export type AnswerMap = AttemptState["answers"];
export interface Snapshot {
  sectionKey: SectionKey;
  elapsedSec: number;
  currentIndex: number;
}

export function Runner({
  initial,
  sections,
}: {
  initial: AttemptState;
  sections: Partial<Record<SectionKey, PublicSection>>;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [answers, setAnswers] = useState<AnswerMap>(initial.answers);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justStarted, setJustStarted] = useState(false);
  const snapshotRef = useRef<Snapshot | null>(null);

  const key = state.currentSection;
  const section = sections[key]!;
  const sectionState = state.sectionStates[key];

  const fail = (msg: string) => {
    setError(msg);
    setTimeout(() => setError(null), 6000);
  };

  const onAnswer = (questionId: string, choice: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { flagged: prev[questionId]?.flagged ?? false, choice } }));
    void saveAnswerAction(state.id, questionId, choice).then((r) => !r.ok && fail(r.error));
  };

  const onFlag = (questionId: string, flagged: boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { choice: prev[questionId]?.choice ?? null, flagged } }));
    void setFlagAction(state.id, questionId, flagged).then((r) => !r.ok && fail(r.error));
  };

  const begin = async () => {
    setBusy(true);
    const r = await beginSectionAction(state.id);
    setBusy(false);
    if (!r.ok) return fail(r.error);
    setJustStarted(true);
    snapshotRef.current = null;
    setState(r.data);
  };

  const finishSection = async (elapsedSec: number) => {
    const r = await finishSectionAction(state.id, key, elapsedSec);
    if (!r.ok) {
      fail(r.error);
      throw new Error(r.error);
    }
    snapshotRef.current = null;
    if (r.data.completed) {
      router.replace(`/attempt/${state.id}/results`);
      return;
    }
    setJustStarted(false);
    setState(r.data.state);
  };

  const continueBreak = async () => {
    setBusy(true);
    const r = await continueAfterBreakAction(state.id);
    setBusy(false);
    if (!r.ok) return fail(r.error);
    setState(r.data);
  };

  const openLeave = () => {
    cancelSpeech();
    setLeaveOpen(true);
  };

  const saveAndLeave = async () => {
    const snap = state.phase === "questions" ? snapshotRef.current ?? undefined : undefined;
    const r = await saveAndLeaveAction(state.id, snap);
    if (!r.ok) return fail(r.error);
    router.push("/home");
  };

  const discard = async () => {
    const r = await discardAttemptAction(state.id);
    if (!r.ok) return fail(r.error);
    router.push("/home");
  };

  const sectionNo = state.currentSectionIdx + 1;
  const sectionCount = state.sections.length;

  let body: React.ReactNode;
  if (state.phase === "intro") {
    body = (
      <SectionIntro
        section={section}
        label={sectionCount > 1 ? `Section ${sectionNo} of ${sectionCount}` : "Practice"}
        practice={state.mode === "section"}
        onStart={begin}
        onLeave={openLeave}
        busy={busy}
      />
    );
  } else if (state.phase === "break") {
    const next = state.sections[state.currentSectionIdx + 1];
    body = <BreakScreen finished={section.title} next={next} onContinue={continueBreak} onLeave={openLeave} busy={busy} />;
  } else if (key === "listening" && state.mode === "full") {
    body = (
      <ListeningRunner
        key={`${state.id}-listening`}
        attemptId={state.id}
        section={section}
        answers={answers}
        onAnswer={onAnswer}
        initialIndex={state.currentIndex}
        initialElapsed={sectionState?.elapsedSec ?? 0}
        paused={leaveOpen}
        autoStart={justStarted}
        onLeave={openLeave}
        onFinish={finishSection}
        snapshotRef={snapshotRef}
      />
    );
  } else {
    body = (
      <QuestionRunner
        key={`${state.id}-${key}`}
        attemptId={state.id}
        section={section}
        answers={answers}
        onAnswer={onAnswer}
        onFlag={onFlag}
        initialIndex={state.currentIndex}
        initialElapsed={sectionState?.elapsedSec ?? 0}
        paused={leaveOpen}
        onLeave={openLeave}
        onFinish={finishSection}
        snapshotRef={snapshotRef}
      />
    );
  }

  return (
    <>
      {body}
      <LeaveDialog
        open={leaveOpen}
        onCancel={() => setLeaveOpen(false)}
        onSaveAndLeave={saveAndLeave}
        onDiscard={discard}
        note={
          state.phase === "questions" && key === "listening" && state.mode === "full"
            ? "If you go back to the test, the current recording will play again from the start."
            : undefined
        }
      />
      {error && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm text-white shadow-lg">
          {error}
        </div>
      )}
    </>
  );
}

function SectionIntro({
  section,
  label,
  practice,
  onStart,
  onLeave,
  busy,
}: {
  section: PublicSection;
  label: string;
  practice: boolean;
  onStart: () => void;
  onLeave: () => void;
  busy: boolean;
}) {
  const info = SECTION_INFO[section.key];
  const d = section.directions;
  const blocks: { title: string; text: string }[] =
    section.key === "listening"
      ? (["A", "B", "C"] as const).map((p) => ({ title: PART_LABELS[p], text: d[p] ?? "" }))
      : section.key === "structure"
        ? [
            { title: PART_LABELS.structure, text: d.structure ?? "" },
            { title: PART_LABELS.written, text: d.written ?? "" },
          ]
        : [{ title: "Directions", text: d.general ?? "" }];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar title={section.title} progress={label} onLeave={onLeave} />
      <div className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
        <p className="text-sm font-medium uppercase tracking-wider text-pink-strong">{label}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{section.title}</h1>
        <p className="mt-2 text-muted">
          {section.questions.length} questions ·{" "}
          {section.timed ? `${info.timeLimitSec / 60} minutes` : practice ? "no time limit" : "about 35 minutes, paced by the audio"}
        </p>
        <div className="mt-8 space-y-4">
          {blocks.map((b) => (
            <div key={b.title} className="rounded-2xl border border-line p-5">
              <h2 className="font-semibold">{b.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">{b.text}</p>
            </div>
          ))}
        </div>
        {section.key === "listening" && (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            <Headphones size={16} /> Turn your sound on.{" "}
            {practice
              ? "In practice, every question has its own audio player: press play to listen, and play again as often as you like."
              : "Each recording plays only once."}
          </p>
        )}
        <Button size="lg" className="mt-8" onClick={onStart} disabled={busy}>
          {busy ? "Starting…" : section.timed ? "Start section — the timer begins" : "Start section"}
        </Button>
      </div>
    </div>
  );
}

function BreakScreen({
  finished,
  next,
  onContinue,
  onLeave,
  busy,
}: {
  finished: string;
  next?: SectionKey;
  onContinue: () => void;
  onLeave: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar title="Break" onLeave={onLeave} />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 text-center">
        <div className="rounded-full bg-pink-tint p-5 text-pink-strong">
          <Coffee size={36} />
        </div>
        <h1 className="mt-6 text-2xl font-semibold">
          {finished} — done! <Heart size={20} className="align-[-2px]" />
        </h1>
        <p className="mt-3 text-muted">
          Take a breath, stretch, drink some water. The next section starts when you&apos;re ready.
        </p>
        {next && (
          <p className="mt-6 text-sm text-ink">
            Next: <b>{SECTION_INFO[next].title}</b> · {SECTION_INFO[next].questionCount} questions
          </p>
        )}
        <Button size="lg" className="mt-8" onClick={onContinue} disabled={busy}>
          {busy ? "One moment…" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
