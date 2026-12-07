import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

const globalDB = globalThis;

function firstValue(...values) {
  return values.find((value) => typeof value === "string" && value.trim()) || "";
}

// Supabase's Vercel integration exposes POSTGRES_URL (pooled). Prefer an
// explicit DATABASE_URL, then fall back to the integration variables.
export function databaseUrl() {
  return firstValue(
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.SUPABASE_DB_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  );
}

function readCaCertificate() {
  if (process.env.DATABASE_SSL_CA_PEM)
    return process.env.DATABASE_SSL_CA_PEM.replace(/\\n/g, "\n");
  if (process.env.DATABASE_SSL_CA)
    return readFileSync(process.env.DATABASE_SSL_CA);
  return undefined;
}

function sslOptions(url) {
  // Supabase always requires TLS, even when DATABASE_SSL is left at false for
  // a local PostgreSQL instance.
  const requiresTls =
    process.env.DATABASE_SSL === "true" ||
    /sslmode=(require|verify-ca|verify-full)/i.test(url) ||
    /supabase\.(co|com)/i.test(url);
  if (!requiresTls) return false;
  const ca = readCaCertificate();
  return {
    rejectUnauthorized:
      process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false",
    ...(ca ? { ca } : {}),
  };
}

function connectionLimit() {
  const configured = Number(process.env.DATABASE_CONNECTION_LIMIT);
  if (Number.isFinite(configured) && configured > 0)
    return Math.min(Math.floor(configured), 20);
  // Serverless instances scale horizontally; keep each pool small so
  // Supabase's connection limit is not exhausted.
  return process.env.VERCEL ? 2 : 5;
}

export function pool() {
  const url = databaseUrl();
  if (!url)
    throw new Error("DATABASE_URL is not configured. Follow README setup.");
  if (!globalDB.portfolioPool) {
    const created = new Pool({
      connectionString: url,
      max: connectionLimit(),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: true,
      application_name: "ai-engineer-portfolio",
      ssl: sslOptions(url),
    });
    created.on("error", (error) =>
      console.error("Database pool error:", error.code || error.name),
    );
    globalDB.portfolioPool = created;
  }
  return globalDB.portfolioPool;
}

export function db() {
  return drizzle(pool());
}
