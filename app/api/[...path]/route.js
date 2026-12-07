import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { eq, desc, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db.mjs";
import {
  owner,
  sessions,
  settings,
  entries,
  messages,
  media,
} from "@/lib/schema.mjs";
import {
  profileSchema,
  entrySchema,
  contactSchema,
  loginSchema,
  passwordSchema,
  references,
} from "@/lib/validation.mjs";
import { getProfile, getEntries } from "@/lib/content.mjs";
import {
  authenticated,
  requireAdmin,
  checkOrigin,
  clientKey,
  rateLimit,
  readJSON,
  errorResponse,
  HttpError,
  newSession,
  cookieSession,
  hash,
} from "@/lib/security.mjs";
import { putFile, getFile, removeFile } from "@/lib/storage.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const configuredUploadMb = Number(process.env.MAX_UPLOAD_MB);
const uploadMb =
  Number.isFinite(configuredUploadMb) && configuredUploadMb > 0
    ? Math.min(configuredUploadMb, process.env.VERCEL ? 4 : 8)
    : process.env.VERCEL
      ? 4
      : 8;
const uploadLimit = uploadMb * 1024 * 1024;
const ok = (data) =>
  Response.json(data, { headers: { "Cache-Control": "no-store" } });
async function validateMedia(profile, items) {
  const ids = [...references(profile, items)];
  if (!ids.length) return;
  const rows = await db().select().from(media).where(inArray(media.id, ids));
  if (rows.length !== ids.length)
    throw new HttpError(400, "A selected file no longer exists.");
  for (const row of rows) {
    if (profile?.cv === row.id) {
      if (row.mime !== "application/pdf")
        throw new HttpError(400, "Choose a PDF for the CV.");
    } else if (!row.mime.startsWith("image/"))
      throw new HttpError(400, "Choose an image for image fields.");
  }
}
function refresh() {
  revalidatePath("/", "layout");
}
export async function GET(request, { params }) {
  try {
    const parts = (await params).path;
    const [scope, id] = parts;
    if (scope === "media" && id) {
      const [row] = await db().select().from(media).where(eq(media.id, id));
      if (!row) throw new HttpError(404, "File not found.");
      const allowed = references(await getProfile(), await getEntries(true));
      if (!allowed.has(id) && !(await authenticated()))
        throw new HttpError(404, "File not found.");
      return new Response(await getFile(row), {
        headers: {
          "Content-Type": row.mime,
          "Content-Length": String(row.bytes),
          "Content-Disposition": `${row.mime === "application/pdf" ? "attachment" : "inline"}; filename="${row.filename.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    await requireAdmin();
    if (scope === "admin" && id === "data") {
      const [profile, items, inbox, files] = await Promise.all([
        getProfile(),
        getEntries(false),
        db()
          .select()
          .from(messages)
          .orderBy(desc(messages.createdAt))
          .limit(500),
        db().select().from(media).orderBy(desc(media.createdAt)),
      ]);
      return ok({ profile, items, inbox, files });
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request, { params }) {
  try {
    checkOrigin(request);
    const parts = (await params).path;
    const [scope, action] = parts;
    if (scope === "auth" && action === "login") {
      await rateLimit(`login-ip:${clientKey(request)}`, 15, 900);
      const input = loginSchema.parse(await readJSON(request, 2000));
      await rateLimit(`login-email:${input.email.toLowerCase()}`, 10, 900);
      const [admin] = await db().select().from(owner).where(eq(owner.id, 1));
      const fallback =
        "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxlgUIgLgpkEXAh/.FVqbHPhZ5K";
      const valid = await bcrypt.compare(
        input.password,
        admin?.passwordHash || fallback,
      );
      if (!admin || !valid || admin.email !== input.email.toLowerCase())
        throw new HttpError(401, "Invalid email or password.");
      await newSession();
      return ok({ success: true });
    }
    if (scope === "contact") {
      await rateLimit(`contact:${clientKey(request)}`, 5, 3600);
      const input = contactSchema.parse(await readJSON(request, 8000));
      if (
        input.website ||
        Date.now() - input.startedAt < 1500 ||
        Date.now() - input.startedAt > 86400000
      )
        throw new HttpError(400, "Please refresh the page and try again.");
      const { name, email, subject, service, message } = input;
      await db()
        .insert(messages)
        .values({
          id: randomUUID(),
          name,
          email,
          subject,
          service,
          message,
          createdAt: new Date(),
        });
      if (process.env.SMTP_HOST && process.env.CONTACT_NOTIFY_EMAIL) {
        try {
          const nodemailer = (await import("nodemailer")).default;
          const transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === "true",
            connectionTimeout: 4000,
            socketTimeout: 4000,
            auth: process.env.SMTP_USER
              ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
              : undefined,
          });
          await transport.sendMail({
            from: process.env.SMTP_FROM,
            to: process.env.CONTACT_NOTIFY_EMAIL,
            replyTo: email,
            subject: "New portfolio enquiry",
            text: `From: ${name} <${email}>\nService: ${service}\nSubject: ${subject}\n\n${message}`,
          });
        } catch (e) {
          console.error(
            "Notification failed; message saved:",
            e.code || e.name,
          );
        }
      }
      return ok({ success: true });
    }
    await requireAdmin();
    if (scope === "auth" && action === "logout") {
      const session = await cookieSession();
      await db()
        .delete(sessions)
        .where(eq(sessions.hash, hash(session.token)));
      session.destroy();
      return ok({ success: true });
    }
    if (scope === "auth" && action === "password") {
      const input = await readJSON(request, 2000);
      const next = passwordSchema.parse(input.newPassword);
      if (
        typeof input.currentPassword !== "string" ||
        input.currentPassword.length > 72
      )
        throw new HttpError(400, "Enter your current password.");
      await rateLimit("password-change", 8, 900);
      const [admin] = await db().select().from(owner).where(eq(owner.id, 1));
      if (!(await bcrypt.compare(input.currentPassword, admin.passwordHash)))
        throw new HttpError(400, "Current password is incorrect.");
      await db().transaction(async (tx) => {
        await tx
          .update(owner)
          .set({ passwordHash: await bcrypt.hash(next, 12) })
          .where(eq(owner.id, 1));
        await tx.delete(sessions);
      });
      (await cookieSession()).destroy();
      return ok({ success: true });
    }
    if (scope === "admin" && action === "profile") {
      const data = profileSchema.parse(await readJSON(request));
      await validateMedia(data, []);
      await db()
        .insert(settings)
        .values({ id: 1, data })
        .onDuplicateKeyUpdate({ set: { data } });
      refresh();
      return ok({ success: true });
    }
    if (scope === "admin" && action === "entries") {
      const input = entrySchema.parse(await readJSON(request));
      await validateMedia(null, [input]);
      const id = parts[2] || randomUUID();
      if (!/^[a-f0-9-]{36}$/.test(id))
        throw new HttpError(400, "Invalid item ID.");
      if (parts[2]) {
        const [old] = await db()
          .select()
          .from(entries)
          .where(eq(entries.id, id));
        if (!old) throw new HttpError(404, "Item not found.");
        await db().update(entries).set(input).where(eq(entries.id, id));
      } else
        await db()
          .insert(entries)
          .values({ id, ...input });
      refresh();
      return ok({ id });
    }
    if (scope === "admin" && action === "messages") {
      const { id, isRead } = await readJSON(request, 1000);
      if (typeof id !== "string" || typeof isRead !== "boolean")
        throw new HttpError(400, "Invalid message update.");
      await db().update(messages).set({ isRead }).where(eq(messages.id, id));
      return ok({ success: true });
    }
    if (scope === "admin" && action === "upload") {
      await rateLimit("upload", 30, 3600);
      const chunks = [];
      let size = 0;
      const reader = request.body?.getReader();
      if (!reader) throw new HttpError(400, "Choose a file.");
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > uploadLimit + 5000) {
          await reader.cancel();
          throw new HttpError(413, `Maximum upload size is ${uploadMb} MB.`);
        }
        chunks.push(Buffer.from(value));
      }
      const form = await new Response(Buffer.concat(chunks), {
        headers: { "Content-Type": request.headers.get("content-type") || "" },
      }).formData();
      const file = form.get("file");
      if (!file || typeof file.arrayBuffer !== "function")
        throw new HttpError(400, "Choose a file.");
      if (file.size > uploadLimit)
        throw new HttpError(413, `Maximum file size is ${uploadMb} MB.`);
      let bytes = Buffer.from(await file.arrayBuffer());
      let mime, extension;
      if (
        file.type === "application/pdf" &&
        bytes.subarray(0, 5).toString() === "%PDF-" &&
        bytes.subarray(-1024).includes(Buffer.from("%%EOF"))
      ) {
        if (
          /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA)\b/i.test(
            bytes.toString("latin1"),
          )
        )
          throw new HttpError(
            400,
            "Use a plain PDF without scripts, actions, or embedded files.",
          );
        mime = "application/pdf";
        extension = "pdf";
      } else if (
        ["image/png", "image/jpeg", "image/webp"].includes(file.type)
      ) {
        try {
          const image = sharp(bytes, {
            limitInputPixels: 25000000,
            animated: false,
          });
          const info = await image.metadata();
          if (!["png", "jpeg", "webp"].includes(info.format))
            throw new Error("format");
          bytes = await image
            .rotate()
            .resize({
              width: 1800,
              height: 1800,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 85 })
            .toBuffer();
          mime = "image/webp";
          extension = "webp";
        } catch {
          throw new HttpError(
            400,
            "Choose a valid PNG, JPEG, or WebP image under 25 megapixels.",
          );
        }
      } else
        throw new HttpError(
          400,
          "Only PNG, JPEG, WebP, and PDF files are accepted.",
        );
      const id = randomUUID();
      const key = `${id}.${extension}`;
      const storage = await putFile(key, bytes, mime);
      try {
        await db()
          .insert(media)
          .values({
            id,
            key,
            storage,
            mime,
            bytes: bytes.length,
            filename: `${
              file.name
                .replace(/\.[^.]+$/, "")
                .replace(/[^a-zA-Z0-9._-]/g, "_")
                .slice(0, 140) || "file"
            }.${extension}`,
            createdAt: new Date(),
          });
      } catch (e) {
        await removeFile({ key, storage });
        throw e;
      }
      return ok({ id });
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(request, { params }) {
  try {
    checkOrigin(request);
    await requireAdmin();
    const [scope, action, id] = (await params).path;
    if (scope !== "admin") throw new HttpError(404, "Not found.");
    if (action === "entries" && id)
      await db().delete(entries).where(eq(entries.id, id));
    else if (action === "demo")
      await db().delete(entries).where(eq(entries.demo, true));
    else if (action === "messages" && id)
      await db().delete(messages).where(eq(messages.id, id));
    else if (action === "media" && id) {
      if (references(await getProfile(), await getEntries(false)).has(id))
        throw new HttpError(
          409,
          "This file is in use. Remove it from the profile or content first.",
        );
      const [row] = await db().select().from(media).where(eq(media.id, id));
      if (row) {
        await removeFile(row);
        await db().delete(media).where(eq(media.id, id));
      }
    } else throw new HttpError(404, "Not found.");
    refresh();
    return ok({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
