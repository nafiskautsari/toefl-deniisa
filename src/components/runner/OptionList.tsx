"use client";

import { LETTERS } from "@/lib/content/schema";

export function OptionList({
  options,
  selected,
  onSelect,
  disabled = false,
}: {
  options: string[];
  selected: string | null | undefined;
  onSelect: (letter: string) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" className="flex flex-col gap-2.5">
      {options.map((text, i) => {
        const letter = LETTERS[i];
        const isSel = selected === letter;
        return (
          <button
            key={letter}
            type="button"
            role="radio"
            aria-checked={isSel}
            disabled={disabled}
            onClick={() => onSelect(letter)}
            className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isSel
                ? "border-pink-accent bg-pink-tint/60"
                : "border-line bg-white hover:border-pink-accent/60 hover:bg-pink-soft"
            }`}
          >
            <span
              className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                isSel ? "border-pink-accent bg-pink-accent text-white" : "border-line text-muted"
              }`}
            >
              {letter}
            </span>
            <span className="text-[15px] leading-relaxed text-ink">{text}</span>
          </button>
        );
      })}
    </div>
  );
}
