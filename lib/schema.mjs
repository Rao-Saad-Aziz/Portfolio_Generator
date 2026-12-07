import {
  mysqlTable,
  int,
  varchar,
  text,
  json,
  boolean,
  datetime,
} from "drizzle-orm/mysql-core";
export const owner = mysqlTable("owner", {
  id: int("id").primaryKey(),
  email: varchar("email", { length: 254 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
});
export const sessions = mysqlTable("sessions", {
  hash: varchar("hash", { length: 64 }).primaryKey(),
  expires: datetime("expires").notNull(),
});
export const settings = mysqlTable("settings", {
  id: int("id").primaryKey(),
  data: json("data").notNull(),
});
export const entries = mysqlTable("entries", {
  id: varchar("id", { length: 36 }).primaryKey(),
  kind: varchar("kind", { length: 24 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  published: boolean("published").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
  demo: boolean("demo").notNull().default(false),
  data: json("data").notNull(),
});
export const messages = mysqlTable("messages", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  subject: varchar("subject", { length: 160 }).notNull(),
  service: varchar("service", { length: 100 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: datetime("created_at").notNull(),
});
export const media = mysqlTable("media", {
  id: varchar("id", { length: 36 }).primaryKey(),
  filename: varchar("filename", { length: 180 }).notNull(),
  mime: varchar("mime", { length: 60 }).notNull(),
  bytes: int("bytes").notNull(),
  storage: varchar("storage", { length: 10 }).notNull(),
  key: varchar("object_key", { length: 100 }).notNull(),
  createdAt: datetime("created_at").notNull(),
});
