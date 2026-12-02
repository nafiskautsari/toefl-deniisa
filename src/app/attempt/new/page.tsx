import { redirect } from "next/navigation";
import { AppShell, Card } from "@/components/AppShell";
import { StartPanel } from "@/components/StartPanel";
import { LinkButton } from "@/components/ui/Button";
import { getActiveAttempt } from "@/lib/attempts";
import { isSectionKey, SECTION_INFO } from "@/lib/content/sections";
import { SECTION_ORDER, type SectionKey } from "@/lib/content/types";

export const dynamic = "force-dynamic";

export default async function NewAttemptPage({ searchParams }: PageProps<"/attempt/new">) {
  const sp = await searchParams;
  const mode = sp.mode === "section" ? "section" : "full";
  const section = sp.section;
  if (mode === "section" && !isSectionKey(section)) redirect("/practice");

  const active = await getActiveAttempt();
  const sections: SectionKey[] = mode === "full" ? SECTION_ORDER : [section as SectionKey];
  const includesListening = sections.includes("listening");

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold tracking-tight">
        {mode === "full" ? "Full Test" : `${SECTION_INFO[sections[0]].title} · Practice`}
      </h1>
      <p className="mt-2 text-muted">Please read the rules before you begin.</p>

      {active ? (
        <Card className="mt-8">
          <p className="font-medium">You already have a test in progress.</p>
          <p className="mt-1 text-sm text-muted">Continue it, or discard it from the Home page, before starting a new one.</p>
          <div className="mt-4 flex gap-2">
            <LinkButton href={`/attempt/${active.id}`}>Continue it</LinkButton>
            <LinkButton href="/home" variant="secondary">
              Back to Home
            </LinkButton>
          </div>
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
          <Card>
            <h2 className="font-semibold">Sections</h2>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {sections.map((key, i) => (
                  <tr key={key} className="border-t border-line first:border-t-0">
                    <td className="py-2.5 pr-3 text-muted">{i + 1}</td>
                    <td className="py-2.5 pr-3 font-medium">{SECTION_INFO[key].title}</td>
                    <td className="py-2.5 pr-3 text-muted">{SECTION_INFO[key].questionCount} questions</td>
                    <td className="py-2.5 text-right text-muted">
                      {SECTION_INFO[key].timed ? `${SECTION_INFO[key].timeLimitSec / 60} min` : "≈ 35 min (audio-paced)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2 className="mt-8 font-semibold">Rules</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink/90">
              {includesListening && (
                <>
                  <li>
                    <b>Listening</b> is audio-paced. Each recording plays <b>only once</b> — there is no pause, replay or
                    going back.
                  </li>
                  <li>
                    After each spoken question you have <b>12 seconds</b> to answer before the test moves on. You can press{" "}
                    <i>Next</i> to move on sooner.
                  </li>
                </>
              )}
              {sections.some((s) => s !== "listening") && (
                <li>
                  In <b>Structure</b> and <b>Reading</b> you can move freely between questions and flag them for review
                  until the section timer runs out.
                </li>
              )}
              {sections.length > 1 && (
                <li>Once you finish a section, you cannot go back to it. There is a short break between sections.</li>
              )}
              <li>You will not see whether your answers are right until the end.</li>
              <li>
                Need to stop? Use <b>Leave test</b> at the top. You can save and continue later — the timer pauses while
                you&apos;re away.
              </li>
            </ul>
          </Card>

          <StartPanel mode={mode} section={mode === "section" ? sections[0] : undefined} needsAudio={includesListening} />
        </div>
      )}
    </AppShell>
  );
}
