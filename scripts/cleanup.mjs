import { pool } from "../lib/db.mjs";
import { cleanupExpired } from "../lib/cleanup.mjs";
try {
  const result = await cleanupExpired();
  console.log(
    `Removed ${result.sessionsDeleted} expired sessions and ${result.rateLimitsDeleted} rate-limit buckets.`,
  );
} finally {
  await pool().end();
}
