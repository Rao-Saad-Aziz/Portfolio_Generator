import test from "node:test";
import assert from "node:assert/strict";
const base = process.env.APP_URL || "http://localhost:3000";
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;
let cookie = "";
async function call(
  path,
  body,
  method = "POST",
  session = cookie,
  origin = base,
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(origin ? { Origin: origin } : {}),
      ...(session ? { Cookie: session } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    redirect: "manual",
  });
  return response;
}
test(
  "public routes, authentication, content visibility, contact storage, and logout",
  { skip: !email || !password },
  async () => {
    const health = await fetch(base + '/api/health');
    assert.ok([200, 503].includes(health.status));
    for (const path of ["/", "/about", "/contact", "/admin/login"])
      assert.equal((await fetch(base + path)).status, 200, path);
    assert.equal((await call("/api/admin/data", null, "GET", "")).status, 401);
    assert.equal(
      (await call("/api/admin/profile", {}, "POST", "")).status,
      401,
    );
    assert.equal(
      (
        await call(
          "/api/auth/login",
          { email, password },
          "POST",
          "",
          "https://evil.example",
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/auth/login",
          { email, password: "wrong-password" },
          "POST",
          "",
        )
      ).status,
      401,
    );
    const login = await call(
      "/api/auth/login",
      { email, password },
      "POST",
      "",
    );
    assert.equal(login.status, 200);
    cookie = login.headers.get("set-cookie").split(";")[0];
    const data = await (await call("/api/admin/data", null, "GET")).json();
    assert.ok(Array.isArray(data.items));
    const title = "Integration " + Date.now();
    const item = {
      kind: "project",
      title,
      published: false,
      featured: true,
      sortOrder: 99,
      data: { summary: "Testing draft visibility.", category: "Test" },
    };
    const created = await call("/api/admin/entries", item);
    assert.equal(created.status, 200);
    const { id } = await created.json();
    try {
      assert.equal((await (await fetch(base)).text()).includes(title), false);
      assert.equal(
        (await call("/api/admin/entries/" + id, { ...item, published: true }))
          .status,
        200,
      );
      assert.equal((await (await fetch(base)).text()).includes(title), true);
      assert.equal(
        (await call("/api/admin/entries/" + id, { ...item, published: false }))
          .status,
        200,
      );
      assert.equal((await (await fetch(base)).text()).includes(title), false);
    } finally {
      await call("/api/admin/entries/" + id, null, "DELETE");
    }
    const subject = "Test enquiry " + Date.now();
    assert.equal(
      (
        await call(
          "/api/contact",
          {
            name: "Integration Test",
            email: "test@example.com",
            subject,
            service: "",
            message: "This is a verification message.",
            website: "",
            startedAt: Date.now() - 4000,
          },
          "POST",
          "",
        )
      ).status,
      200,
    );
    const inbox = await (await call("/api/admin/data", null, "GET")).json();
    const msg = inbox.inbox.find((m) => m.subject === subject);
    assert.ok(msg);
    assert.equal(
      (await call("/api/admin/messages", { id: msg.id, isRead: true })).status,
      200,
    );
    await call("/api/admin/messages/" + msg.id, null, "DELETE");
    assert.equal((await call("/api/auth/logout")).status, 200);
    assert.equal((await call("/api/admin/data", null, "GET")).status, 401);
  },
);
