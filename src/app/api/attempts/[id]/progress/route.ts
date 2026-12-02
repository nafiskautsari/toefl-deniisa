import { saveProgress } from "@/lib/attempts";
import { isSectionKey } from "@/lib/content/sections";

/**
 * Receives `navigator.sendBeacon` saves when the tab is hidden or closed,
 * so the timer is never more than a moment out of date.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/attempts/[id]/progress">) {
  const { id } = await ctx.params;
  try {
    const body = (await request.json()) as { sectionKey?: unknown; elapsedSec?: unknown; currentIndex?: unknown };
    if (!isSectionKey(body.sectionKey)) return new Response("bad section", { status: 400 });
    await saveProgress(id, {
      sectionKey: body.sectionKey,
      elapsedSec: typeof body.elapsedSec === "number" ? body.elapsedSec : undefined,
      currentIndex: typeof body.currentIndex === "number" ? body.currentIndex : undefined,
    });
    return new Response(null, { status: 204 });
  } catch {
    return new Response("error", { status: 500 });
  }
}
