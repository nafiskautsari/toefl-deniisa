import Link from "next/link";
import { BookOpen, Clock, Headphones, History, PenLine, PlayCircle } from "lucide-react";
import { discardFromHomeAction } from "@/actions/attempt";
import { AppShell, Card } from "@/components/AppShell";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { LinkButton } from "@/components/ui/Button";
import { Heart } from "@/components/ui/Heart";
import { personal } from "@/config/personal";
import { getActiveAttempt, getHistory } from "@/lib/attempts";
import { SECTION_INFO } from "@/lib/content/sections";
import type { SectionKey } from "@/lib/content/types";
import { formatDate, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const { notice } = await searchParams;
  const [active, history] = await Promise.all([getActiveAttempt(), getHistory()]);
  const lastFull = history.find((h) => h.mode === "full");
  const activeSections = active ? (JSON.parse(active.sections) as SectionKey[]) : [];

  return (
    <AppShell>
      <div className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight">
          Hello, {personal.herName} <Heart size={24} className="align-[-2px]" />
        </h1>
        <p className="mt-2 text-muted">What would you like to do today?</p>
      </div>

      {notice === "active" && (
        <div className="mb-6 rounded-xl border border-pink-tint bg-pink-soft px-4 py-3 text-sm text-pink-strong">
          You already have a test in progress. Continue it or discard it before starting a new one.
        </div>
      )}

      {active && (
        <Card className="mb-8 border-pink-accent/40 bg-pink-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-pink-strong">Continue your test</p>
              <p className="mt-1 text-lg font-semibold">
                {active.mode === "full" ? "Full Test" : `${SECTION_INFO[activeSections[0]].title} practice`}
              </p>
              <p className="mt-1 text-sm text-muted">
                Currently on: {SECTION_INFO[activeSections[active.currentSectionIdx]].title} · last saved{" "}
                {formatDateTime(active.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <form action={discardFromHomeAction}>
                <input type="hidden" name="id" value={active.id} />
                <ConfirmSubmit
                  message="Discard this attempt? It will be deleted and won't count in your history."
                  className="text-sm"
                >
                  Discard
                </ConfirmSubmit>
              </form>
              <LinkButton href={`/attempt/${active.id}`} size="lg">
                <PlayCircle size={18} /> Continue
              </LinkButton>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-pink-tint p-2.5 text-pink-strong">
              <Clock size={22} />
            </div>
            <h2 className="text-xl font-semibold">Full Test</h2>
          </div>
          <p className="mt-3 flex-1 text-sm text-muted">
            The complete TOEFL ITP-style test: Listening, Structure &amp; Written Expression and Reading. 140 questions,
            about 2 hours, strict timing like the real exam.
          </p>
          <div className="mt-6">
            {active ? (
              <span className="text-sm text-muted">Finish or discard your current test first.</span>
            ) : (
              <LinkButton href="/attempt/new?mode=full" size="lg">
                Start Full Test
              </LinkButton>
            )}
          </div>
        </Card>

        <Card className="flex flex-col">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-pink-tint p-2.5 text-pink-strong">
              <PenLine size={22} />
            </div>
            <h2 className="text-xl font-semibold">Section Practice</h2>
          </div>
          <p className="mt-3 flex-1 text-sm text-muted">
            Practice one section with its real timer, then review every answer at the end.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><Headphones size={15} /> Listening</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5"><PenLine size={15} /> Structure</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5"><BookOpen size={15} /> Reading</span>
          </div>
          <div className="mt-6">
            <LinkButton href="/practice" variant="secondary" size="lg">
              Choose a section
            </LinkButton>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-pink-tint p-2.5 text-pink-strong">
              <History size={22} />
            </div>
            <div>
              <h2 className="font-semibold">Your latest full test</h2>
              {lastFull ? (
                <p className="text-sm text-muted">
                  {formatDate(lastFull.completedAt)} · estimated score{" "}
                  <span className="font-semibold text-pink-strong">{lastFull.totalScore}</span>
                </p>
              ) : (
                <p className="text-sm text-muted">No full tests yet. Your scores will show up here.</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {lastFull && (
              <LinkButton href={`/attempt/${lastFull.id}/results`} variant="secondary">
                See results
              </LinkButton>
            )}
            <Link href="/history" className="self-center px-3 text-sm text-muted hover:text-pink-strong">
              All history →
            </Link>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
