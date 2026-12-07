import test from "node:test";
import assert from "node:assert/strict";
import {
  entrySchema,
  profileSchema,
  contactSchema,
  passwordSchema,
  references,
  defaults,
} from "../lib/validation.mjs";
test("links reject script schemes and embedded credentials", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,hello",
    "https://user:pass@example.com",
  ])
    assert.equal(
      profileSchema.safeParse({ ...defaults, github: url }).success,
      false,
    );
  assert.equal(
    profileSchema.safeParse({
      ...defaults,
      github: "https://github.com/example",
    }).success,
    true,
  );
});
test("drafts default to private and unknown admin fields are stripped", () => {
  const item = entrySchema.parse({
    kind: "project",
    title: "Test",
    data: {},
    demo: false,
    id: "injected",
  });
  assert.equal(item.published, false);
  assert.equal(item.id, undefined);
  assert.equal(item.demo, undefined);
});
test("reject unsupported kinds, excessive text, and malformed file references", () => {
  assert.equal(
    entrySchema.safeParse({ kind: "owner", title: "x", data: {} }).success,
    false,
  );
  assert.equal(
    profileSchema.safeParse({ ...defaults, photo: "../../etc/passwd" }).success,
    false,
  );
  assert.equal(
    entrySchema.safeParse({ kind: "project", title: "x".repeat(161), data: {} })
      .success,
    false,
  );
});
test("passwords cannot be silently truncated by bcrypt", () => {
  assert.equal(passwordSchema.safeParse("a".repeat(11)).success, false);
  assert.equal(passwordSchema.safeParse("😀".repeat(25)).success, false);
  assert.equal(
    passwordSchema.safeParse("A-long-test-passphrase-2026").success,
    true,
  );
});
test("contact form enforces usable email and message length", () => {
  assert.equal(
    contactSchema.safeParse({
      name: "A",
      email: "bad",
      message: "short",
      startedAt: Date.now(),
    }).success,
    false,
  );
  assert.equal(
    contactSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      message: "A meaningful test message.",
      startedAt: Date.now(),
    }).success,
    true,
  );
});
test("reference protection includes profile files and project screenshots", () => {
  const set = references({ photo: "a", cv: "b" }, [
    { data: { image: "c", screenshots: ["d", "c"] } },
  ]);
  assert.deepEqual([...set], ["a", "b", "c", "d"]);
});
