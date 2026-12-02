"use client";

import type { ReactNode } from "react";
import type { PublicSection } from "@/lib/content/types";
import type { AnswerMap } from "./Runner";

/**
 * CBT-style question number panel shown on the right side of the test screen.
 * Numbers are grouped by part (or passage). When `onJump` is omitted the panel
 * only shows progress (used in Listening, where jumping is not allowed).
 */
export function QuestionNav({
  section,
  answers,
  current,
  onJump,
  footer,
}: {
  section: PublicSection;
  answers: AnswerMap;
  current: number;
  onJump?: (index: number) => void;
  footer?: ReactNode;
}) {
  const qs = section.questions;
  const answered = qs.filter((q) => answers[q.id]?.choice).length;
  const flagged = qs.filter((q) => answers[q.id]?.flagged).length;

  const groups = section.breakdown
    .map((b) => ({ ...b, items: qs.filter((q) => q.breakdownKey === b.key) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="flex max-h-[calc(100vh-5.5rem)] flex-col rounded-2xl border border-line bg-white lg:sticky lg:top-[4.5rem]">
      <div className="border-b border-line px-4 py-3">
        <p className="text-sm font-semibold text-ink">Questions</p>
        <p className="mt-0.5 text-xs text-muted">
          {answered} of {qs.length} answered
          {flagged > 0 && ` · ${flagged} flagged`}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {groups.map((g) => (
          <div key={g.key} className="mb-4 last:mb-0">
            <p className="mb-2 truncate text-[11px] font-medium uppercase tracking-wide text-muted" title={g.label}>
              {shortLabel(g.label)}
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {g.items.map((q) => {
                const a = answers[q.id];
                const isCurrent = q.index === current;
                const cls = isCurrent
                  ? "border-pink-strong bg-pink-accent text-white font-semibold"
                  : a?.choice
                    ? "border-pink-tint bg-pink-tint text-pink-strong"
                    : "border-line bg-white text-muted";
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={!onJump}
                    onClick={() => onJump?.(q.index)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${q.index + 1}${a?.choice ? ", answered" : ""}${a?.flagged ? ", flagged" : ""}`}
                    className={`relative h-8 rounded-md border text-xs tabular-nums transition-colors ${cls} ${
                      onJump ? "cursor-pointer hover:border-pink-accent" : "cursor-default"
                    }`}
                  >
                    {q.index + 1}
                    {a?.flagged && (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-line px-4 py-3">
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-muted">
          <Legend swatch="border-pink-strong bg-pink-accent">Current</Legend>
          <Legend swatch="border-pink-tint bg-pink-tint">Answered</Legend>
          <Legend swatch="border-line bg-white">Not answered</Legend>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Flagged
          </li>
        </ul>
        {footer && <div className="mt-3">{footer}</div>}
      </div>
    </aside>
  );
}

function Legend({ swatch, children }: { swatch: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded border ${swatch}`} /> {children}
    </li>
  );
}

/** "Part A · Short dialogs" → "Part A · Short dialogs"; "Passage 2 · The Pony Express" stays readable but compact. */
function shortLabel(label: string) {
  return label.length > 34 ? label.slice(0, 32) + "…" : label;
}
