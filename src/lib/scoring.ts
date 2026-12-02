import table from "../../content/scoring/itp-conversion.json";
import type { SectionKey } from "./content/types";

export const SECTION_MIN = table.sectionMinimum;
export const TOTAL_MIN = 310;
export const TOTAL_MAX = 677;

/** Raw (number correct) → converted section score (31–68). */
export function convertSection(section: SectionKey, raw: number): number {
  const row = table[section];
  const clamped = Math.max(0, Math.min(row.length - 1, Math.round(raw)));
  return Math.max(SECTION_MIN, row[clamped]);
}

export function maxConverted(section: SectionKey): number {
  const row = table[section];
  return row[row.length - 1];
}

/** Total = (L + S + R) × 10 / 3, rounded. */
export function totalScore(converted: { listening: number; structure: number; reading: number }): number {
  return Math.round(((converted.listening + converted.structure + converted.reading) * 10) / 3);
}

/** Rough CEFR level for an ITP total. Approximate. */
export function cefrFor(total: number): string {
  if (total >= 627) return "C1";
  if (total >= 543) return "B2";
  if (total >= 460) return "B1";
  if (total >= 337) return "A2";
  return "A1";
}
