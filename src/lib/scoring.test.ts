import { describe, expect, it } from "vitest";
import table from "../../content/scoring/itp-conversion.json";
import { cefrFor, convertSection, totalScore } from "./scoring";

describe("conversion table", () => {
  it("has one entry per possible raw score", () => {
    expect(table.listening).toHaveLength(51);
    expect(table.structure).toHaveLength(41);
    expect(table.reading).toHaveLength(51);
  });

  it("never decreases as raw score goes up", () => {
    for (const key of ["listening", "structure", "reading"] as const) {
      const row = table[key];
      for (let i = 1; i < row.length; i++) expect(row[i]).toBeGreaterThanOrEqual(row[i - 1]);
    }
  });
});

describe("convertSection", () => {
  it("clamps to the section minimum of 31", () => {
    expect(convertSection("listening", 0)).toBe(31);
    expect(convertSection("structure", 0)).toBe(31);
    expect(convertSection("reading", 0)).toBe(31);
  });

  it("gives the maximum for a perfect section", () => {
    expect(convertSection("listening", 50)).toBe(68);
    expect(convertSection("structure", 40)).toBe(68);
    expect(convertSection("reading", 50)).toBe(67);
  });

  it("clamps out-of-range raw scores", () => {
    expect(convertSection("structure", 99)).toBe(68);
    expect(convertSection("reading", -3)).toBe(31);
  });
});

describe("totalScore", () => {
  it("ranges from 310 to 677", () => {
    expect(totalScore({ listening: 31, structure: 31, reading: 31 })).toBe(310);
    expect(totalScore({ listening: 68, structure: 68, reading: 67 })).toBe(677);
  });

  it("rounds (L+S+R)*10/3", () => {
    expect(totalScore({ listening: 50, structure: 50, reading: 51 })).toBe(503);
  });
});

describe("cefrFor", () => {
  it("maps totals to approximate levels", () => {
    expect(cefrFor(630)).toBe("C1");
    expect(cefrFor(550)).toBe("B2");
    expect(cefrFor(470)).toBe("B1");
    expect(cefrFor(400)).toBe("A2");
    expect(cefrFor(310)).toBe("A1");
  });
});
