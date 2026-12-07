import { pool } from "../lib/db.mjs";
try {
  await pool().execute("DELETE FROM sessions WHERE expires < UTC_TIMESTAMP()");
  await pool().execute(
    "DELETE FROM rate_limits WHERE expires < UTC_TIMESTAMP()",
  );
  console.log("Expired sessions and rate-limit buckets removed.");
} finally {
  await pool().end();
}
