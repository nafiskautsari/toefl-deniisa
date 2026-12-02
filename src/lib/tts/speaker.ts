"use client";

import type { ScriptLine, Speaker } from "../content/schema";

/**
 * Small wrapper around the browser's Web Speech API.
 * - Picks different English voices for the man, the woman and the narrator.
 * - Speaks one line at a time (long utterances get cut off in some browsers).
 * - Resolves when the whole set of lines is finished, or rejects with "cancelled".
 */

const FEMALE = /(zira|aria|jenny|michelle|ava|emma|sonia|libby|samantha|susan|hazel|female|woman|ana|natasha|clara|catherine|karen|moira|tessa|serena|victoria|allison|joanna|salli|kimberly)/i;
const MALE = /(david|mark|guy|andrew|brian|christopher|eric|roger|steffan|ryan|george|james|male|man\b|daniel|alex|fred|tom|aaron|arthur|oliver|william|matthew|justin|joey)/i;

export interface VoiceMap {
  man: SpeechSynthesisVoice | null;
  woman: SpeechSynthesisVoice | null;
  narrator: SpeechSynthesisVoice | null;
}

const VOICE_TUNING: Record<Speaker, { pitch: number; rate: number }> = {
  man: { pitch: 0.9, rate: 0.95 },
  woman: { pitch: 1.1, rate: 0.95 },
  narrator: { pitch: 1, rate: 0.92 },
};

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

/** Voices load asynchronously in Chrome; wait for them (up to ~2s). */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", done);
    setTimeout(done, 2000);
  });
}

function englishVoices(voices: SpeechSynthesisVoice[]) {
  const en = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
  const us = en.filter((v) => v.lang.toLowerCase().replace("_", "-") === "en-us");
  return { en, us };
}

/** Prefer natural/online voices (Edge "Natural", Google) over robotic local ones. */
function quality(v: SpeechSynthesisVoice): number {
  let q = 0;
  if (/natural|neural|online/i.test(v.name)) q += 3;
  if (/google/i.test(v.name)) q += 2;
  if (v.lang.toLowerCase().replace("_", "-") === "en-us") q += 1;
  return q;
}

export function pickVoices(voices: SpeechSynthesisVoice[]): VoiceMap {
  const { en, us } = englishVoices(voices);
  const pool = (us.length >= 2 ? us : en).slice().sort((a, b) => quality(b) - quality(a));
  if (!pool.length) return { man: null, woman: null, narrator: null };

  const female = pool.filter((v) => FEMALE.test(v.name) && !MALE.test(v.name));
  const male = pool.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));
  // "Google US English" is a female voice without a name hint.
  const googleUs = pool.find((v) => /google us english/i.test(v.name));
  if (googleUs && !female.includes(googleUs)) female.push(googleUs);

  const woman = female[0] ?? pool[0];
  const man = male[0] ?? pool.find((v) => v !== woman) ?? pool[0];
  const narrator =
    male.find((v) => v !== man) ?? female.find((v) => v !== woman) ?? pool.find((v) => v !== man && v !== woman) ?? man;
  return { man, woman, narrator };
}

let voiceMapPromise: Promise<VoiceMap> | null = null;
export function getVoiceMap(): Promise<VoiceMap> {
  if (!voiceMapPromise) voiceMapPromise = loadVoices().then(pickVoices);
  return voiceMapPromise;
}

// Keep references so Chrome doesn't garbage-collect utterances (which skips `onend`).
const alive = new Set<SpeechSynthesisUtterance>();
let generation = 0;

function speakLine(line: ScriptLine, voices: VoiceMap, gen: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (gen !== generation) return reject(new Error("cancelled"));
    const u = new SpeechSynthesisUtterance(line.text);
    const voice = voices[line.speaker];
    const tune = VOICE_TUNING[line.speaker];
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = "en-US";
    }
    u.pitch = tune.pitch;
    u.rate = tune.rate;
    // If the same voice is used for two roles, separate them by pitch.
    if (voice && line.speaker === "man" && voices.woman === voice) u.pitch = 0.7;
    if (voice && line.speaker === "narrator" && (voices.man === voice || voices.woman === voice)) u.rate = 0.88;

    alive.add(u);
    // Safety net in case `onend` never fires: estimate the duration generously.
    const words = line.text.split(/\s+/).length;
    const fallback = setTimeout(finish, (words / 2 + 4) * 1000 / u.rate);
    let settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      clearTimeout(fallback);
      alive.delete(u);
      if (gen !== generation) reject(new Error("cancelled"));
      else resolve();
    }
    u.onend = finish;
    u.onerror = (e) => {
      if (e.error === "interrupted" || e.error === "canceled") {
        settled = true;
        clearTimeout(fallback);
        alive.delete(u);
        reject(new Error("cancelled"));
      } else finish();
    };
    window.speechSynthesis.speak(u);
  });
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Speak the lines in order. Rejects with Error("cancelled") if `cancelSpeech()` is called. */
export async function speakLines(lines: ScriptLine[]): Promise<void> {
  if (!isSpeechSupported()) throw new Error("Speech is not supported in this browser.");
  const gen = ++generation;
  window.speechSynthesis.cancel();
  const voices = await getVoiceMap();
  for (let i = 0; i < lines.length; i++) {
    for (const sentence of splitSentences(lines[i].text)) {
      await speakLine({ ...lines[i], text: sentence }, voices, gen);
    }
    if (i < lines.length - 1) await pause(450);
    if (gen !== generation) throw new Error("cancelled");
  }
}

/** Split long text into sentences so no single utterance runs too long. */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?]+(?:[.!?]+["')\]]*|$)\s*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  return parts.length ? parts : [text];
}

export function cancelSpeech() {
  generation++;
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}

export function isCancelled(err: unknown) {
  return err instanceof Error && err.message === "cancelled";
}
