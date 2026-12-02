import { notFound, redirect } from "next/navigation";
import { AppShell, Card } from "@/components/AppShell";
import { LinkButton } from "@/components/ui/Button";
import { Heart } from "@/components/ui/Heart";
import { cheerFor } from "@/config/personal";
import { computeResults, getAttemptState } from "@/lib/attempts";
import { getTest } from "@/lib/content/load";
import { formatDate, formatDuration } from "@/lib/format";
import { cefrFor, maxConverted, TOTAL_MAX, TOTAL_MIN } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function ResultsPage({ params }: PageProps<"/attempt/[id]/results">) {
  const { id } = await params;
  const state = await getAttemptState(id);
  if (!state) notFound();
  if (state.status === "in_progress") redirect(`/attempt/${id}`);
  if (state.status === "abandoned") redirect("/home");

  const test = getTest(state.testId);
  const results = computeResults(state, test);
  const isFull = state.mode === "full";
  const headline = isFull ? results.totalScore! : results.sections[0].converted;

  return (
    <AppShell>
      <div className="text-center">
        <p className="text-sm text-muted">
          {isFull ? "Full Test" : `${results.sections[0].title} practice`} · {formatDate(state.completedAt ?? state.createdAt)}
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-pink-strong">
          {cheerFor(results.cheerScore)} <Heart size={22} className="align-[-3px]" />
        </h1>
      </div>

      <Card className="mx-auto mt-8 max-w-xl text-center">
        <p className="text-sm font-medium uppercase tracking-wider text-muted">
          {isFull ? "Estimated TOEFL ITP score" : "Estimated section score"}
        </p>
        <p className="mt-2 text-6xl font-semibold tracking-tight text-ink tabular-nums">{headline}</p>
        <p className="mt-2 text-sm text-muted">
          {isFull
            ? `on a scale of ${TOTAL_MIN}–${TOTAL_MAX} · roughly CEFR ${cefrFor(headline)}`
            : `on a scale of 31–${maxConverted(results.sections[0].key)} · ${results.sections[0].raw} of ${results.sections[0].total} correct`}
        </p>
        {isFull && (
          <p className="mt-1 text-xs text-muted">This is an estimate based on a published conversion table, not an official ETS score.</p>
        )}
      </Card>

      <div className={`mt-8 grid gap-6 ${results.sections.length > 1 ? "md:grid-cols-3" : "mx-auto max-w-xl"}`}>
        {results.sections.map((s) => (
          <Card key={s.key}>
            <p className="text-sm text-muted">{s.title}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tabular-nums">{s.converted}</span>
              <span className="text-sm text-muted">
                · {s.raw}/{s.total} correct
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">Time used: {formatDuration(s.elapsedSec)}</p>
            <div className="mt-5 space-y-3">
              {s.breakdown.map((b) => (
                <div key={b.key}>
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="truncate text-ink/80">{b.label}</span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {b.correct}/{b.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-pink-tint">
                    <div className="h-full rounded-full bg-pink-accent" style={{ width: `${(b.correct / b.total) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-10 flex justify-center gap-3">
        <LinkButton href={`/attempt/${id}/review`} size="lg">
          Review answers
        </LinkButton>
        <LinkButton href="/home" variant="secondary" size="lg">
          Back to Home
        </LinkButton>
      </div>
    </AppShell>
  );
}
