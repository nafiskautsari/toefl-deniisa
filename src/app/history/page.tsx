import Link from "next/link";
import { AppShell, Card } from "@/components/AppShell";
import { ScoreChart } from "@/components/ScoreChart";
import { LinkButton } from "@/components/ui/Button";
import { getHistory } from "@/lib/attempts";
import { SECTION_INFO } from "@/lib/content/sections";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const history = await getHistory();
  const fullTests = history
    .filter((h) => h.mode === "full" && h.totalScore != null)
    .slice()
    .reverse()
    .map((h, i) => ({ n: i + 1, date: formatDate(h.completedAt), score: h.totalScore! }));

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold tracking-tight">History</h1>
      <p className="mt-2 text-muted">Every finished test and practice, newest first.</p>

      {history.length === 0 ? (
        <Card className="mt-8 text-center">
          <p className="text-muted">Nothing here yet. Your first result will show up after you finish a test.</p>
          <LinkButton href="/home" className="mt-4">
            Go to Home
          </LinkButton>
        </Card>
      ) : (
        <>
          {fullTests.length > 0 && (
            <Card className="mt-8">
              <h2 className="font-semibold">Full test scores over time</h2>
              <div className="mt-4 h-64">
                <ScoreChart data={fullTests} />
              </div>
            </Card>
          )}

          <Card className="mt-6 overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Listening</th>
                  <th className="px-3 py-3 font-medium">Structure</th>
                  <th className="px-3 py-3 font-medium">Reading</th>
                  <th className="px-3 py-3 font-medium">Total</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-line last:border-0">
                    <td className="px-6 py-3 whitespace-nowrap">{formatDate(h.completedAt)}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted">
                      {h.mode === "full" ? "Full test" : `${SECTION_INFO[h.sections[0]].short} practice`}
                    </td>
                    {(["listening", "structure", "reading"] as const).map((k) => (
                      <td key={k} className="px-3 py-3 tabular-nums">
                        {h.converted[k] != null ? (
                          <>
                            {h.converted[k]}
                            <span className="ml-1 text-xs text-muted">({h.raw[k]})</span>
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    ))}
                    <td className="px-3 py-3 font-semibold tabular-nums text-pink-strong">{h.totalScore ?? "—"}</td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <Link href={`/attempt/${h.id}/results`} className="text-muted hover:text-pink-strong">
                        Results
                      </Link>
                      <span className="mx-2 text-line">|</span>
                      <Link href={`/attempt/${h.id}/review`} className="text-muted hover:text-pink-strong">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="mt-3 text-xs text-muted">Section columns show the converted score with the number correct in brackets.</p>
        </>
      )}
    </AppShell>
  );
}
