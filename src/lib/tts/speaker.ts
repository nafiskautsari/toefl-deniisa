"use client";

import type { ScriptLine, Speaker } from "../content/schema";

/**
 * Small wrapper around the browser's Web Speech API.
 * - Picks different English voices for the man, the woman and the narrator.
 * - Speaks one sentence at a time (long utterances get cut off in some browsers).
 * - Detects lines that fail or "finish" without ever being spoken (e.g. Brave's fake
 *   anti-fingerprinting voices), retries them with another real voice, and stops
 *   using the broken voice.
 * - Resolves when everything was spoken; rejects with Error("cancelled") when
 *   cancelSpeech() is called, or Error("unavailable") when no voice can speak.
 */

const FEMALE = /(zira|aria|jenny|michelle|ava|emma|sonia|libby|samantha|susan|hazel|female|woman|natasha|clara|catherine|karen|moira|tessa|serena|victoria|allison|joanna|salli|kimberly|google us english)/i;
const MALE = /(david|mark|guy|andrew|brian|christopher|eric|roger|steffan|ryan|george|james|male|daniel|alex|fred|aaron|arthur|oliver|william|matthew|justin|joey)/i;
/** Voices from real speech engines. Brave adds made-up voices with random names, which can't speak. */
const TRUSTED = /^(microsoft|google|apple)\b|^(samantha|alex|daniel|karen|moira|tessa|fred|victoria|allison|ava|serena|tom|oliver)\b/i;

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

export function isBrave(): boolean {
  return typeof navigator !== "undefined" && "brave" in navigator;
}

/** What to tell the user when no voice could speak. */
export function speechHelp(): string {
  return isBrave()
    ? "Brave is blocking the speech voices. Click the Brave Shields (lion) icon in the address bar, turn Shields off for this site and reload — or open the app in Microsoft Edge or Google Chrome."
    : "Your browser couldn't play the audio. Please check your volume, or open the app in Microsoft Edge or Google Chrome.";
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

const vid = (v: SpeechSynthesisVoice) => `${v.voiceURI}|${v.name}`;
const badVoices = new Set<string>();

/** English voices that are usable, best first. Unknown (possibly fake) voices only if nothing else exists. */
function rankedEnglish(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const en = voices.filter((v) => v.lang?.toLowerCase().startsWith("en") && !badVoices.has(vid(v)));
  const trusted = en.filter((v) => TRUSTED.test(v.name));
  const pool = trusted.length ? trusted : en;
  return pool.slice().sort((a, b) => quality(b) - quality(a));
}

/** Prefer natural/online voices (Edge "Natural", Google) and US English. */
function quality(v: SpeechSynthesisVoice): number {
  let q = 0;
  if (/natural|neural|online/i.test(v.name)) q += 3;
  if (/google/i.test(v.name)) q += 2;
  if (v.lang.toLowerCase().replace("_", "-") === "en-us") q += 1;
  return q;
}

export function pickVoices(voices: SpeechSynthesisVoice[]): VoiceMap {
  const pool = rankedEnglish(voices);
  if (!pool.length) return { man: null, woman: null, narrator: null };

  const female = pool.filter((v) => FEMALE.test(v.name) && !MALE.test(v.name));
  const male = pool.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));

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

class SpeakFailed extends Error {
  constructor() {
    super("failed");
  }
}

/** Speak one utterance with a specific voice (null = browser default). */
function speakOnce(text: string, speaker: Speaker, voice: SpeechSynthesisVoice | null, map: VoiceMap, gen: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (gen !== generation) return reject(new Error("cancelled"));
    const u = new SpeechSynthesisUtterance(text);
    const tune = VOICE_TUNING[speaker];
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = "en-US";
    }
    u.pitch = tune.pitch;
    u.rate = tune.rate;
    // If the same voice is used for two roles, separate them by pitch / speed.
    if (voice && speaker === "man" && map.woman === voice) u.pitch = 0.7;
    if (voice && speaker === "narrator" && (map.man === voice || map.woman === voice)) u.rate = 0.88;

    const words = text.split(/\s+/).length;
    const t0 = performance.now();
    let started = false;
    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(noStart);
      clearTimeout(fallback);
      alive.delete(u);
      fn();
    };
    const fail = () => settle(() => reject(gen !== generation ? new Error("cancelled") : new SpeakFailed()));
    const done = () => settle(() => (gen !== generation ? reject(new Error("cancelled")) : resolve()));

    // Speech must start within a few seconds (online voices can take a moment).
    const noStart = setTimeout(() => !started && fail(), 6000);
    // Safety net in case `onend` never fires after speech started.
    const fallback = setTimeout(done, ((words / 2 + 6) * 1000) / u.rate);

    u.onstart = () => {
      started = true;
    };
    u.onend = () => {
      // "Ended" without starting, almost instantly → nothing was spoken.
      if (!started && performance.now() - t0 < 250 && words > 1) fail();
      else done();
    };
    u.onerror = (e) => {
      if (e.error === "interrupted" || e.error === "canceled") settle(() => reject(new Error("cancelled")));
      else fail();
    };
    alive.add(u);
    window.speechSynthesis.speak(u);
  });
}

/** Speak a sentence, falling back to other real voices (then the default voice) if one fails. */
async function speakSentence(text: string, speaker: Speaker, map: VoiceMap, gen: number): Promise<void> {
  const first = map[speaker];
  const others = rankedEnglish(window.speechSynthesis.getVoices()).filter((v) => v !== first);
  const candidates: (SpeechSynthesisVoice | null)[] = [...(first ? [first] : []), ...others.slice(0, 3), null];
  for (const voice of candidates) {
    if (voice && badVoices.has(vid(voice))) continue;
    try {
      await speakOnce(text, speaker, voice, map, gen);
      if (voice !== first) voiceMapPromise = null; // pick voices again next time, without the bad one
      return;
    } catch (err) {
      if (!(err instanceof SpeakFailed)) throw err;
      if (voice) badVoices.add(vid(voice));
    }
  }
  throw new Error("unavailable");
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Speak the lines in order. Rejects with Error("cancelled") or Error("unavailable"). */
export async function speakLines(lines: ScriptLine[]): Promise<void> {
  if (!isSpeechSupported()) throw new Error("unavailable");
  const gen = ++generation;
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
    await pause(60); // some engines drop a speak() issued right after cancel()
  }
  const map = await getVoiceMap();
  for (let i = 0; i < lines.length; i++) {
    for (const sentence of splitSentences(lines[i].text)) {
      if (gen !== generation) throw new Error("cancelled");
      await speakSentence(sentence, lines[i].speaker, map, gen);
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

export function isUnavailable(err: unknown) {
  return err instanceof Error && err.message === "unavailable";
}
