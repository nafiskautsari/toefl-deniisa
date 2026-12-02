"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  AttemptError,
  beginSection,
  continueAfterBreak,
  createAttempt,
  discardAttempt,
  finishSection,
  getAttemptState,
  saveAnswer,
  saveProgress,
  setFlag,
  touchAttempt,
  type AttemptState,
} from "@/lib/attempts";
import { isSectionKey } from "@/lib/content/sections";
import type { SectionKey } from "@/lib/content/types";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof AttemptError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Something went wrong while saving. Please try again." };
  }
}

/** Used by the start form on /attempt/new. */
export async function startAttemptAction(formData: FormData): Promise<void> {
  const mode = formData.get("mode") === "section" ? "section" : "full";
  const section = formData.get("section");
  if (mode === "section" && !isSectionKey(section)) redirect("/practice");
  let id: string;
  try {
    id = await createAttempt(mode, mode === "section" ? (section as SectionKey) : undefined);
  } catch (err) {
    if (err instanceof AttemptError) redirect("/home?notice=active");
    throw err;
  }
  revalidatePath("/home");
  redirect(`/attempt/${id}`);
}

async function stateOf(id: string): Promise<AttemptState> {
  const s = await getAttemptState(id);
  if (!s) throw new AttemptError("Attempt not found.");
  return s;
}

export async function beginSectionAction(id: string) {
  return run(async () => {
    await beginSection(id);
    return stateOf(id);
  });
}

export async function saveAnswerAction(id: string, questionId: string, choice: string | null) {
  return run(() => saveAnswer(id, questionId, choice));
}

export async function setFlagAction(id: string, questionId: string, flagged: boolean) {
  return run(() => setFlag(id, questionId, flagged));
}

export async function saveProgressAction(
  id: string,
  p: { sectionKey: SectionKey; elapsedSec?: number; currentIndex?: number },
) {
  return run(() => saveProgress(id, p));
}

export async function finishSectionAction(id: string, sectionKey: SectionKey, elapsedSec?: number) {
  return run(async () => {
    const { completed } = await finishSection(id, sectionKey, elapsedSec);
    if (completed) revalidatePath("/home");
    return { completed, state: await stateOf(id) };
  });
}

export async function continueAfterBreakAction(id: string) {
  return run(async () => {
    await continueAfterBreak(id);
    return stateOf(id);
  });
}

/** "Save & leave": progress is already saved; just bump it as the most recent attempt. */
export async function saveAndLeaveAction(
  id: string,
  p?: { sectionKey: SectionKey; elapsedSec?: number; currentIndex?: number },
) {
  return run(async () => {
    if (p) await saveProgress(id, p);
    await touchAttempt(id);
    revalidatePath("/home");
  });
}

export async function discardAttemptAction(id: string) {
  return run(async () => {
    await discardAttempt(id);
    revalidatePath("/home");
    revalidatePath("/history");
  });
}

/** Discard from the home page (form post). */
export async function discardFromHomeAction(formData: FormData): Promise<void> {
  const id = formData.get("id");
  if (typeof id === "string") await discardAttempt(id);
  revalidatePath("/home");
  redirect("/home");
}
