import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { eq, gt, and } from "drizzle-orm";
import { db, pool } from "./db.mjs";
import { sessions } from "./schema.mjs";
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const hash = (value) => createHash("sha256").update(value).digest("hex");
export async function cookieSession() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32 || password.startsWith("REPLACE_"))
    throw new Error("Configure a random SESSION_SECRET.");
  return getIronSession(await cookies(), {
    password,
    cookieName: "portfolio_session",
    ttl: 28800,
    cookieOptions: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 28800,
    },
  });
}
export async function authenticated() {
  const session = await cookieSession();
  if (!session.token) return false;
  const [row] = await db()
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.hash, hash(session.token)),
        gt(sessions.expires, new Date()),
      ),
    );
  return !!row;
}
export async function requireAdmin() {
  if (!(await authenticated()))
    throw new HttpError(401, "Please sign in to continue.");
}
export async function newSession() {
  const session = await cookieSession();
  if (session.token)
    await db()
      .delete(sessions)
      .where(eq(sessions.hash, hash(session.token)));
  session.token = randomBytes(32).toString("hex");
  await db()
    .insert(sessions)
    .values({
      hash: hash(session.token),
      expires: new Date(Date.now() + 28800000),
    });
  await session.save();
}
function allowedOrigins() {
  return [
    process.env.APP_URL || "http://localhost:3000",
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean);
}
export function checkOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins().includes(origin))
    throw new HttpError(403, "Request origin is not allowed.");
}
export function clientKey(request) {
  // Vercel overwrites x-forwarded-for, so it can be trusted there. Elsewhere
  // keep TRUSTED_IP_HEADER=none unless your proxy behaviour is confirmed.
  let header = process.env.TRUSTED_IP_HEADER;
  if ((!header || header === "none") && process.env.VERCEL)
    header = "x-forwarded-for";
  return header && header !== "none"
    ? (request.headers.get(header) || "unknown").split(",")[0].trim().slice(0, 100)
    : "shared";
}
export async function rateLimit(key, limit, seconds) {
  const bucket = hash(key + ":" + Math.floor(Date.now() / (seconds * 1000)));
  const result = await pool().query(
    `INSERT INTO rate_limits (bucket, hits, expires)
     VALUES ($1, 1, now() + ($2 * interval '1 second'))
     ON CONFLICT (bucket) DO UPDATE SET hits = rate_limits.hits + 1
     RETURNING hits`,
    [bucket, seconds],
  );
  if (result.rows[0].hits > limit)
    throw new HttpError(429, "Too many attempts. Please try again later.");
}
export async function readJSON(request, max = 60000) {
  if (
    !(request.headers.get("content-type") || "").startsWith("application/json")
  )
    throw new HttpError(415, "Send JSON data.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Request body is required.");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "Request is too large.");
    }
    chunks.push(Buffer.from(value));
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}
export function errorResponse(e) {
  if (e.name === "ZodError")
    return Response.json(
      {
        error: e.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; "),
      },
      { status: 400 },
    );
  if (e instanceof HttpError)
    return Response.json({ error: e.message }, { status: e.status });
  console.error("Request failed:", e.code || e.name);
  return Response.json(
    { error: "Something went wrong. Please try again." },
    { status: 500 },
  );
}
