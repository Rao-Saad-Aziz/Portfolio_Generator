import { siteUrl } from "@/lib/content.mjs";
export default function sitemap() {
  return ["", "/about", "/contact"].map((path) => ({
    url: siteUrl() + path,
    changeFrequency: "monthly",
    priority: path ? 0.7 : 1,
  }));
}
