import { BookOpen, Headphones, PenLine } from "lucide-react";
import { AppShell, Card } from "@/components/AppShell";
import { LinkButton } from "@/components/ui/Button";
import { SECTION_INFO } from "@/lib/content/sections";
import { SECTION_ORDER } from "@/lib/content/types";
import { getActiveAttempt } from "@/lib/attempts";

export const dynamic = "force-dynamic";

const ICONS = { listening: Headphones, structure: PenLine, reading: BookOpen };

export default async function PracticePage() {
  const active = await getActiveAttempt();
  return (
    <AppShell>
      <h1 className="text-3xl font-semibold tracking-tight">Section Practice</h1>
      <p className="mt-2 text-muted">
        Pick one section. It runs with the same rules and timer as in the full test, and you can review everything at the
        end.
      </p>
      {active && (
        <div className="mt-6 rounded-xl border border-pink-tint bg-pink-soft px-4 py-3 text-sm text-pink-strong">
          You have a test in progress. Continue or discard it from the Home page before starting a practice.
        </div>
      )}
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {SECTION_ORDER.map((key) => {
          const info = SECTION_INFO[key];
          const Icon = ICONS[key];
          return (
            <Card key={key} className="flex flex-col">
              <div className="w-fit rounded-xl bg-pink-tint p-2.5 text-pink-strong">
                <Icon size={22} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">{info.title}</h2>
              <p className="mt-2 flex-1 text-sm text-muted">{info.blurb}</p>
              <p className="mt-4 text-sm text-ink">
                {info.questionCount} questions · {info.timed ? `${info.timeLimitSec / 60} minutes` : "about 35 minutes"}
              </p>
              <div className="mt-5">
                {active ? (
                  <span className="text-sm text-muted">Unavailable while a test is in progress</span>
                ) : (
                  <LinkButton href={`/attempt/new?mode=section&section=${key}`}>Start practice</LinkButton>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
