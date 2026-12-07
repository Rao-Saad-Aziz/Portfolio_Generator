import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool } from "../lib/db.mjs";
import { owner, sessions } from "../lib/schema.mjs";
import { loginSchema, passwordSchema } from "../lib/validation.mjs";
let muted = false;
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!muted) process.stdout.write(chunk, encoding);
    callback();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: !!process.stdin.isTTY,
});
try {
  const mode = process.argv[2];
  if (!["create", "reset"].includes(mode))
    throw new Error("Use create or reset.");
  const [existing] = await db().select().from(owner).where(eq(owner.id, 1));
  if (mode === "create" && existing)
    throw new Error("Owner already exists. Use admin:reset for recovery.");
  if (mode === "reset" && !existing) throw new Error("Create the owner first.");
  const email = (
    process.env.ADMIN_EMAIL || (await rl.question("Admin email: "))
  )
    .trim()
    .toLowerCase();
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    if (!process.stdin.isTTY)
      throw new Error("Set ADMIN_PASSWORD for noninteractive use.");
    process.stdout.write("New password (hidden, at least 12 characters): ");
    muted = true;
    password = await rl.question("");
    muted = false;
    process.stdout.write("\n");
  }
  loginSchema.parse({ email, password });
  passwordSchema.parse(password);
  if (mode === "reset" && email !== existing.email)
    throw new Error("Email must match the existing owner.");
  await db().transaction(async (tx) => {
    const passwordHash = await bcrypt.hash(password, 12);
    if (mode === "create")
      await tx.insert(owner).values({ id: 1, email, passwordHash });
    else await tx.update(owner).set({ passwordHash }).where(eq(owner.id, 1));
    await tx.delete(sessions);
  });
  console.log(
    mode === "create"
      ? "Owner created. Sign in at /admin/login."
      : "Password reset. All sessions revoked.",
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool().end();
}
