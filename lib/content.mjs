import { eq, asc } from "drizzle-orm";
import { db } from "./db.mjs";
import { settings, entries } from "./schema.mjs";
import { defaults } from "./validation.mjs";
export async function getProfile() {
  const [row] = await db().select().from(settings).where(eq(settings.id, 1));
  return { ...defaults, ...row?.data };
}
export async function getEntries(publicOnly = true) {
  return db()
    .select()
    .from(entries)
    .where(publicOnly ? eq(entries.published, true) : undefined)
    .orderBy(asc(entries.sortOrder), asc(entries.title));
}
export function siteUrl() {
  return process.env.APP_URL || "http://localhost:3000";
}
export async function metadataFor(page, path = "") {
  const p = await getProfile();
  const label = page[0].toUpperCase() + page.slice(1);
  const title =
    p[`seo${label}Title`] ||
    `${p.name || "Portfolio"} | ${page === "home" ? p.headline : label}`;
  const description =
    p[`seo${label}Description`] ||
    p.intro ||
    "AI engineering and automation portfolio.";
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}${path}` },
    openGraph: {
      title,
      description,
      url: `${siteUrl()}${path}`,
      type: "website",
      ...(p.photo
        ? { images: [{ url: `${siteUrl()}/api/media/${p.photo}` }] }
        : {}),
    },
    twitter: {
      card: p.photo ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}
