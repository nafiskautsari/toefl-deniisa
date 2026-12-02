/**
 * Deletes all attempts, answers and history (the local DB file).
 * It will be recreated automatically the next time the app starts.
 */
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data");
let removed = 0;
for (const f of ["toefl.db", "toefl.db-wal", "toefl.db-shm", "toefl.db-journal"]) {
  const p = path.join(dir, f);
  if (fs.existsSync(p)) {
    fs.rmSync(p);
    removed++;
  }
}
console.log(removed ? "Database reset. All attempts and history were deleted." : "Nothing to reset.");
