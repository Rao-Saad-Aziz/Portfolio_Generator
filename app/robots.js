import { siteUrl } from "@/lib/content.mjs";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: siteUrl() + "/sitemap.xml",
  };
}
