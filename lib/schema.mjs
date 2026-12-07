import {
  pgTable,
  integer,
  varchar,
  text,
  jsonb,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
export const owner = pgTable("owner", {
  id: integer("id").primaryKey(),
  email: varchar("email", { length: 254 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
});
export const sessions = pgTable("sessions", {
  hash: varchar("hash", { length: 64 }).primaryKey(),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});
export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  data: jsonb("data").notNull(),
});
export const entries = pgTable("entries", {
  id: varchar("id", { length: 36 }).primaryKey(),
  kind: varchar("kind", { length: 24 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  published: boolean("published").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  demo: boolean("demo").notNull().default(false),
  data: jsonb("data").notNull(),
});
export const messages = pgTable("messages", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  subject: varchar("subject", { length: 160 }).notNull(),
  service: varchar("service", { length: 100 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});
export const media = pgTable("media", {
  id: varchar("id", { length: 36 }).primaryKey(),
  filename: varchar("filename", { length: 180 }).notNull(),
  mime: varchar("mime", { length: 60 }).notNull(),
  bytes: integer("bytes").notNull(),
  storage: varchar("storage", { length: 10 }).notNull(),
  key: varchar("object_key", { length: 100 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});
