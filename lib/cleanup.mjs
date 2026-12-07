import { pool } from "./db.mjs";

export async function cleanupExpired() {
  const sessions = await pool().query(
    "DELETE FROM sessions WHERE expires < now()",
  );
  const rateLimits = await pool().query(
    "DELETE FROM rate_limits WHERE expires < now()",
  );
  return {
    sessionsDeleted: sessions.rowCount || 0,
    rateLimitsDeleted: rateLimits.rowCount || 0,
  };
}
