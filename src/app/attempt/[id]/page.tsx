import { notFound, redirect } from "next/navigation";
import { Runner } from "@/components/runner/Runner";
import { getAttemptState } from "@/lib/attempts";
import { toPublicSection } from "@/lib/content/build";
import { getTest } from "@/lib/content/load";
import type { PublicSection, SectionKey } from "@/lib/content/types";

export const dynamic = "force-dynamic";

export default async function AttemptPage({ params }: PageProps<"/attempt/[id]">) {
  const { id } = await params;
  const state = await getAttemptState(id);
  if (!state) notFound();
  if (state.status === "completed") redirect(`/attempt/${id}/results`);
  if (state.status === "abandoned") redirect("/home");

  const test = getTest(state.testId);
  const sections: Partial<Record<SectionKey, PublicSection>> = {};
  for (const key of state.sections) sections[key] = toPublicSection(test.sections[key]);

  return <Runner initial={state} sections={sections} />;
}
