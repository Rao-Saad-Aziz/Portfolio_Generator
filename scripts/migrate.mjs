import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pool } from "../lib/db.mjs";
const conn = await pool().getConnection();
try {
  const [[lock]] = await conn.query(
    "SELECT GET_LOCK('portfolio_migrate',20) AS acquired",
  );
  if (!lock.acquired) throw new Error("Another migration is running.");
  await conn.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY, checksum VARCHAR(64) NOT NULL, applied_at DATETIME NOT NULL)",
  );
  for (const name of (await readdir(new URL("../migrations/", import.meta.url)))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const sql = await readFile(
      new URL(`../migrations/${name}`, import.meta.url),
      "utf8",
    );
    const checksum = createHash("sha256").update(sql).digest("hex");
    const [[existing]] = await conn.execute(
      "SELECT checksum FROM schema_migrations WHERE name=?",
      [name],
    );
    if (existing) {
      if (existing.checksum !== checksum)
        throw new Error(`Applied migration changed: ${name}`);
      continue;
    }
    for (const statement of sql
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean))
      await conn.query(statement);
    await conn.execute(
      "INSERT INTO schema_migrations VALUES (?,?,UTC_TIMESTAMP())",
      [name, checksum],
    );
    console.log(`Applied ${name}`);
  }
  console.log("Database is up to date.");
} finally {
  await conn.query("SELECT RELEASE_LOCK('portfolio_migrate')");
  conn.release();
  await pool().end();
}
