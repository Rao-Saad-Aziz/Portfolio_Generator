import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { readFileSync } from "node:fs";
const globalDB = globalThis;
export function pool() {
  if (!process.env.DATABASE_URL)
    throw new Error("DATABASE_URL is not configured. Follow README setup.");
  if (!globalDB.portfolioPool)
    globalDB.portfolioPool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 5,
      timezone: "Z",
      ...(process.env.DATABASE_SSL === "true"
        ? {
            ssl: {
              rejectUnauthorized: true,
              ...(process.env.DATABASE_SSL_CA
                ? { ca: readFileSync(process.env.DATABASE_SSL_CA) }
                : {}),
            },
          }
        : {}),
    });
  return globalDB.portfolioPool;
}
export function db() {
  return drizzle(pool());
}
