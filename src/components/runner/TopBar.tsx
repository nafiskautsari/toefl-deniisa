"use client";

import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Heart } from "../ui/Heart";

export function TopBar({
  title,
  progress,
  timer,
  onLeave,
}: {
  title: string;
  progress?: string;
  timer?: ReactNode;
  onLeave: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-4 px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="truncate font-semibold text-ink">{title}</span>
          {progress && <span className="shrink-0 text-sm text-muted">{progress}</span>}
        </div>
        {timer}
        <Heart size={14} className="opacity-80" />
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-pink-soft hover:text-pink-strong cursor-pointer"
        >
          <LogOut size={15} /> Leave test
        </button>
      </div>
    </header>
  );
}

export function Countdown({ remaining, warnAt = 300 }: { remaining: number; warnAt?: number }) {
  const s = Math.max(0, Math.ceil(remaining));
  const m = Math.floor(s / 60);
  const sec = String(s % 60).padStart(2, "0");
  const warn = s <= warnAt;
  return (
    <div
      className={`rounded-lg px-3 py-1 font-mono text-sm tabular-nums ${
        warn ? "bg-pink-accent text-white" : "bg-pink-tint text-pink-strong"
      }`}
      aria-label="Time remaining"
      title="Time remaining"
    >
      {m}:{sec}
    </div>
  );
}
