"use client";

import { useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { Volume2 } from "lucide-react";
import { startAttemptAction } from "@/actions/attempt";
import { Card } from "./AppShell";
import { Button } from "./ui/Button";
import { Heart } from "./ui/Heart";
import {
  cancelSpeech,
  getVoiceMap,
  isBrave,
  isSpeechSupported,
  isUnavailable,
  speakLines,
  speechHelp,
  type VoiceMap,
} from "@/lib/tts/speaker";

const noopSubscribe = () => () => {};

const SAMPLE = [
  { speaker: "narrator" as const, text: "This is an audio check." },
  { speaker: "man" as const, text: "Hi! Can you hear me clearly?" },
  { speaker: "woman" as const, text: "Yes, I can hear you perfectly." },
];

export function StartPanel({ mode, section, needsAudio }: { mode: "full" | "section"; section?: string; needsAudio: boolean }) {
  const [heard, setHeard] = useState(!needsAudio);
  const [playing, setPlaying] = useState(false);
  const [voices, setVoices] = useState<VoiceMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const brave = useSyncExternalStore(noopSubscribe, isBrave, () => false);

  async function playSample() {
    if (!isSpeechSupported()) {
      setError("Your browser can't play the listening audio. Please use Google Chrome or Microsoft Edge.");
      return;
    }
    setError(null);
    setPlaying(true);
    try {
      setVoices(await getVoiceMap());
      await speakLines(SAMPLE);
      setVoices(await getVoiceMap()); // may have changed if a broken voice was skipped
    } catch (err) {
      if (isUnavailable(err)) setError(speechHelp());
    } finally {
      setPlaying(false);
    }
  }

  return (
    <Card className="h-fit">
      {needsAudio && (
        <div className="mb-6">
          <h2 className="flex items-center gap-2 font-semibold">
            <Volume2 size={18} className="text-pink-strong" /> Audio check
          </h2>
          <p className="mt-2 text-sm text-muted">
            Turn your volume up and play the sample. You should hear two different voices.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={playing ? cancelSpeech : playSample}>
              {playing ? "Stop" : "Play sample"}
            </Button>
            <Button variant={heard ? "primary" : "secondary"} onClick={() => setHeard(true)} disabled={heard}>
              {heard ? "✓ I can hear it" : "I can hear it"}
            </Button>
          </div>
          {voices && (
            <p className="mt-3 text-xs text-muted">
              Voices: {voices.man?.name ?? "default"} / {voices.woman?.name ?? "default"}
            </p>
          )}
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          <p className="mt-3 text-xs text-muted">
            {brave
              ? "Using Brave? If you hear nothing, turn Brave Shields off for this site (lion icon in the address bar) and reload, or use Edge or Chrome."
              : "Tip: Chrome or Edge give the most natural voices."}
          </p>
        </div>
      )}

      <form action={startAttemptAction}>
        <input type="hidden" name="mode" value={mode} />
        {section && <input type="hidden" name="section" value={section} />}
        <StartButton disabled={!heard} />
        {!heard && <p className="mt-2 text-center text-xs text-muted">Complete the audio check first.</p>}
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Good luck! <Heart size={13} className="align-[-1px]" />
      </p>
    </Card>
  );
}

function StartButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={disabled || pending}>
      {pending ? "Starting…" : "I'm ready — start"}
    </Button>
  );
}
