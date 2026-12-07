import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pool } from "../lib/db.mjs";
const conn = await pool().connect();
try {
  const lock = await conn.query(
    "SELECT pg_try_advisory_lock(hashtext($1)) AS acquired",
    ["portfolio_migrate"],
  );
  if (!lock.rows[0].acquired) throw new Error("Another migration is running.");
  await conn.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY, checksum VARCHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL)",
  );
  for (const name of (await readdir(new URL("../migrations/", import.meta.url)))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const sql = await readFile(
      new URL(`../migrations/${name}`, import.meta.url),
      "utf8",
    );
    const checksum = createHash("sha256").update(sql).digest("hex");
    const existing = await conn.query(
      "SELECT checksum FROM schema_migrations WHERE name=$1",
      [name],
    );
    if (existing.rows[0]) {
      if (existing.rows[0].checksum !== checksum)
        throw new Error(`Applied migration changed: ${name}`);
      continue;
    }
    for (const statement of sql
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean))
      await conn.query(statement);
    await conn.query(
      "INSERT INTO schema_migrations (name, checksum, applied_at) VALUES ($1,$2,now())",
      [name, checksum],
    );
    console.log(`Applied ${name}`);
  }
  console.log("Database is up to date.");
} finally {
  await conn
    .query("SELECT pg_advisory_unlock(hashtext($1))", ["portfolio_migrate"])
    .catch(() => {});
  conn.release();
  await pool().end();
}
