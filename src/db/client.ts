import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/** Override with TOEFL_DATA_DIR (used by the tests to work on a throwaway database). */
export const DB_DIR = process.env.TOEFL_DATA_DIR || path.join(process.cwd(), "data");
export const DB_FILE = path.join(DB_DIR, "toefl.db");

type Db = LibSQLDatabase<typeof schema>;

const g = globalThis as unknown as { __toeflDb?: Promise<{ db: Db; client: Client }> };

async function init(): Promise<{ db: Db; client: Client }> {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const client = createClient({ url: `file:${DB_FILE.replace(/\\/g, "/")}` });
  await client.batch(schema.INIT_SQL, "write");
  return { db: drizzle(client, { schema }), client };
}

/** The database, created automatically on first use. */
export async function getDb(): Promise<Db> {
  if (!g.__toeflDb) {
    g.__toeflDb = init().catch((err) => {
      g.__toeflDb = undefined;
      throw err;
    });
  }
  return (await g.__toeflDb).db;
}
