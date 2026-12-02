import fs from "node:fs";
import path from "node:path";
import { buildTest } from "./build";
import type { TestContent } from "./types";

export const DEFAULT_TEST_ID = "test-1";

const contentDir = () => path.join(process.cwd(), "content", "tests");

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function readTestFiles(testId: string) {
  const dir = path.join(contentDir(), testId);
  return {
    meta: readJson(path.join(dir, "meta.json")),
    listening: readJson(path.join(dir, "listening.json")),
    structure: readJson(path.join(dir, "structure.json")),
    reading: readJson(path.join(dir, "reading.json")),
  };
}

const cache = new Map<string, TestContent>();

/** Load and validate a test. Cached in production; re-read in dev so content edits show up. */
export function getTest(testId: string = DEFAULT_TEST_ID): TestContent {
  if (process.env.NODE_ENV === "production" && cache.has(testId)) return cache.get(testId)!;
  const test = buildTest(readTestFiles(testId));
  cache.set(testId, test);
  return test;
}
