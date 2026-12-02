"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play, Square } from "lucide-react";
import type { ScriptLine } from "@/lib/content/schema";
import { cancelSpeech, isSpeechSupported, isUnavailable, speakLines, speechHelp } from "@/lib/tts/speaker";

const noopSubscribe = () => () => {};
const WORDS_PER_SEC = 2.4;
const GAP_SEC = 0.45;

/** Rough length of the spoken lines (speech synthesis doesn't report a duration). */
export function estimateSeconds(lines: ScriptLine[]): number {
  const words = lines.reduce((n, l) => n + l.text.split(/\s+/).filter(Boolean).length, 0);
  return Math.max(1, words / WORDS_PER_SEC + GAP_SEC * Math.max(0, lines.length - 1));
}

const fmt = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/**
 * Simple audio player for practice mode: nothing plays until the play button is pressed,
 * and pressing play again replays from the start. Give it a `key` per question so it
 * resets (and stops) when the question changes.
 */
export function AudioPlayer({ lines, label }: { lines: ScriptLine[]; label?: string }) {
  const supported = useSyncExternalStore(noopSubscribe, isSpeechSupported, () => true);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const total = estimateSeconds(lines);
  const runRef = useRef(0);

  // Stop the audio when the player goes away (question changed, page left).
  useEffect(() => () => cancelSpeech(), []);

  const play = async () => {
    const run = ++runRef.current;
    setPlaying(true);
    setPos(0);
    const start = performance.now();
    const tick = setInterval(() => {
      // Never show "finished" before the speech actually ends.
      setPos(Math.min(total - 0.5, (performance.now() - start) / 1000));
    }, 200);
    let finished = false;
    setError(null);
    try {
      await speakLines(lines);
      finished = true;
    } catch (err) {
      if (isUnavailable(err) && run === runRef.current) setError(speechHelp());
    } finally {
      clearInterval(tick);
      if (run === runRef.current) {
        setPlaying(false);
        setPos(finished ? total : 0);
      }
    }
  };

  const stop = () => {
    runRef.current++;
    cancelSpeech();
    setPlaying(false);
    setPos(0);
  };

  if (!supported) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        This browser can&apos;t play the audio. Please use Google Chrome or Microsoft Edge.
      </p>
    );
  }

  const pct = Math.min(100, (pos / total) * 100);
  return (
    <div>
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-pink-soft/40 px-4 py-3">
      <button
        type="button"
        onClick={playing ? stop : play}
        aria-label={playing ? "Stop audio" : pos > 0 ? "Play again" : "Play audio"}
        title={playing ? "Stop" : pos > 0 ? "Play again" : "Play"}
        className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-pink-accent text-pink-accent transition-colors hover:bg-pink-accent hover:text-white"
      >
        {playing ? <Square size={18} className="fill-current" /> : <Play size={20} className="ml-0.5 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        {label && <p className="mb-1 truncate text-xs text-muted">{label}</p>}
        <div className="flex items-center gap-3">
          <span className="w-11 shrink-0 font-mono text-sm tabular-nums text-ink/80">{fmt(pos)}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-pink-tint">
            <div
              className="h-full rounded-full bg-pink-accent transition-[width] duration-200 ease-linear"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="w-11 shrink-0 text-right font-mono text-sm tabular-nums text-ink/80">{fmt(total)}</span>
        </div>
      </div>
    </div>
    {error && <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    </div>
  );
}
