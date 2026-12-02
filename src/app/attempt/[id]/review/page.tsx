import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ReviewList } from "@/components/review/ReviewList";
import { getAttemptState } from "@/lib/attempts";
import { getTest } from "@/lib/content/load";
import type { SectionContent } from "@/lib/content/types";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: PageProps<"/attempt/[id]/review">) {
  const { id } = await params;
  const state = await getAttemptState(id);
  if (!state) notFound();
  if (state.status === "in_progress") redirect(`/attempt/${id}`);
  if (state.status === "abandoned") redirect("/home");

  const test = getTest(state.testId);
  const sections: SectionContent[] = state.sections.map((k) => test.sections[k]);

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Review your answers</h1>
          <p className="mt-2 text-muted">See what you got right, what to work on, and why.</p>
        </div>
        <Link href={`/attempt/${id}/results`} className="text-sm text-muted hover:text-pink-strong">
          ← Back to results
        </Link>
      </div>
      <ReviewList sections={sections} answers={state.answers} />
    </AppShell>
  );
}
