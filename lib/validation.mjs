import { z } from "zod";
const text = (max = 500) => z.string().trim().max(max).default("");
const link = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (v) =>
      !v ||
      (/^https?:\/\//i.test(v) &&
        (() => {
          try {
            const u = new URL(v);
            return !u.username && !u.password;
          } catch {
            return false;
          }
        })()),
    "Use a complete http:// or https:// URL.",
  )
  .default("");
const mediaId = z.union([z.literal(""), z.string().uuid()]).default("");
export const kinds = [
  "project",
  "service",
  "skill",
  "experience",
  "education",
  "achievement",
];
export const profileSchema = z.object({
  name: text(100),
  headline: text(160),
  intro: text(700),
  bio: text(6000),
  email: z.union([z.literal(""), z.string().email().max(254)]).default(""),
  location: text(100),
  whatsapp: z
    .string()
    .regex(/^\+?[0-9]{7,15}$|^$/, "Use an international phone number.")
    .default(""),
  bookingUrl: link,
  github: link,
  linkedin: link,
  website: link,
  photo: mediaId,
  cv: mediaId,
  accent: z.enum(["teal", "blue", "violet"]).default("teal"),
  onboarded: z.boolean().default(false),
  heroLabel: text(100),
  projectsHeading: text(160),
  servicesHeading: text(160),
  aboutHeading: text(160),
  contactHeading: text(160),
  contactIntro: text(700),
  primaryLabel: text(60),
  secondaryLabel: text(60),
  footer: text(200),
  process: text(2000),
  showServices: z.boolean().default(true),
  showAchievements: z.boolean().default(true),
  showSkills: z.boolean().default(true),
  showExperience: z.boolean().default(true),
  showEducation: z.boolean().default(true),
  seoHomeTitle: text(70),
  seoHomeDescription: text(170),
  seoAboutTitle: text(70),
  seoAboutDescription: text(170),
  seoContactTitle: text(70),
  seoContactDescription: text(170),
});
export const defaults = profileSchema.parse({
  headline: "AI Engineer & Automation Specialist",
  heroLabel: "AI ENGINEERING / AUTOMATION",
  projectsHeading: "Ideas, engineered into reality.",
  servicesHeading: "From a complex problem to a clear solution.",
  aboutHeading: "The person behind the systems.",
  contactHeading: "Let’s build something useful.",
  contactIntro:
    "Have a project in mind? Share a little about what you want to build.",
  primaryLabel: "View projects",
  secondaryLabel: "Let’s discuss your project",
});
export const entrySchema = z.object({
  kind: z.enum(kinds),
  title: z.string().trim().min(1).max(160),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(-10000).max(10000).default(0),
  data: z.object({
    category: text(100),
    summary: text(1200),
    problem: text(4000),
    solution: text(6000),
    outcome: text(3000),
    technologies: text(500),
    organization: text(160),
    period: text(100),
    url: link,
    repository: link,
    video: link,
    image: mediaId,
    imageAlt: text(180),
    screenshots: z.array(mediaId).max(6).default([]),
  }),
});
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: text(160),
  service: text(100),
  message: z.string().trim().min(10).max(5000),
  website: text(500),
  startedAt: z.number().int().positive(),
});
export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(72)
  .refine(
    (v) => Buffer.byteLength(v, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes.",
  );
export function references(profile, items) {
  return new Set(
    [
      profile?.photo,
      profile?.cv,
      ...items.flatMap((x) => [x.data?.image, ...(x.data?.screenshots || [])]),
    ].filter(Boolean),
  );
}
