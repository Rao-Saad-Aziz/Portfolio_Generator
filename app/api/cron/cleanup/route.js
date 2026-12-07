import { timingSafeEqual } from "node:crypto";
import { cleanupExpired } from "@/lib/cleanup.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request, secret) {
  const header = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return (
    header.length === expected.length && timingSafeEqual(header, expected)
  );
}

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return Response.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  if (!authorized(request, secret))
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  try {
    const result = await cleanupExpired();
    return Response.json(
      { status: "ok", ...result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Cleanup failed:", error.code || error.name);
    return Response.json(
      { error: "Cleanup failed." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
