"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { saveProgressAction } from "@/actions/attempt";
import type { SectionKey } from "@/lib/content/types";

const SAVE_EVERY_MS = 5000;

/**
 * Tracks the time spent in a section. Only counts while `running` is true, so the
 * timer is paused during the Leave dialog and while the app is closed.
 * Saves progress every few seconds and when the tab is hidden or closed.
 */
export function useSectionClock({
  attemptId,
  sectionKey,
  initialElapsed,
  running,
  indexRef,
}: {
  attemptId: string;
  sectionKey: SectionKey;
  initialElapsed: number;
  running: boolean;
  indexRef: RefObject<number>;
}) {
  const accRef = useRef(initialElapsed); // seconds accumulated before the current run
  const startRef = useRef<number | null>(null); // performance.now() when the current run started
  const [elapsed, setElapsed] = useState(initialElapsed);

  const getElapsed = useCallback(() => {
    const extra = startRef.current == null ? 0 : (performance.now() - startRef.current) / 1000;
    return accRef.current + extra;
  }, []);

  // Start / stop.
  useEffect(() => {
    if (running) {
      startRef.current = performance.now();
    } else if (startRef.current != null) {
      accRef.current = getElapsed();
      startRef.current = null;
      setElapsed(Math.floor(accRef.current));
    }
  }, [running, getElapsed]);

  // Tick.
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(Math.floor(getElapsed())), 250);
    return () => clearInterval(t);
  }, [running, getElapsed]);

  // Periodic save.
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      void saveProgressAction(attemptId, {
        sectionKey,
        elapsedSec: Math.floor(getElapsed()),
        currentIndex: indexRef.current,
      });
    }, SAVE_EVERY_MS);
    return () => clearInterval(t);
  }, [running, attemptId, sectionKey, getElapsed, indexRef]);

  // Save when the tab is hidden or closed.
  useEffect(() => {
    const beacon = () => {
      const body = JSON.stringify({
        sectionKey,
        elapsedSec: Math.floor(getElapsed()),
        currentIndex: indexRef.current,
      });
      navigator.sendBeacon?.(`/api/attempts/${attemptId}/progress`, new Blob([body], { type: "application/json" }));
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") beacon();
    };
    window.addEventListener("pagehide", beacon);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", beacon);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [attemptId, sectionKey, getElapsed, indexRef]);

  return { elapsed, getElapsed };
}
