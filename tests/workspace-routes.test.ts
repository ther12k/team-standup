import test from "node:test";
import assert from "node:assert/strict";

// Env fiktif sebelum modul rute dimuat: DB tidak terjangkau dengan sengaja,
// jalur yang diuji harus menolak sebelum menyentuh persistence.
process.env.DATABASE_URL = "postgresql://nobody:nobody@127.0.0.1:1/none";
process.env.WORKSPACE_READONLY_TOKEN = "token-ro-test";
delete process.env.WORKSPACE_ACCESS_TOKEN;

const { workspaceRoutes } = await import("../src/server/routes/workspace");

const ro = { authorization: "Bearer token-ro-test" };

test("PUT token read-only → 403 tanpa persistence", async () => {
  const res = await workspaceRoutes.handle(new Request("http://localhost/api/workspace/", {
    method: "PUT",
    headers: { ...ro, "content-type": "application/json" },
    body: JSON.stringify({ state: {}, baseRevision: 1 }),
  }));
  assert.equal(res.status, 403);
});

test("POST reset token read-only → 403 tanpa persistence", async () => {
  const res = await workspaceRoutes.handle(new Request("http://localhost/api/workspace/reset", {
    method: "POST",
    headers: ro,
  }));
  assert.equal(res.status, 403);
});

test("GET tanpa kredensial → 401", async () => {
  const res = await workspaceRoutes.handle(
    new Request("http://localhost/api/workspace/"),
  );
  assert.equal(res.status, 401);
});

test("GET token salah → 401", async () => {
  const res = await workspaceRoutes.handle(new Request("http://localhost/api/workspace/", {
    headers: { authorization: "Bearer salah" },
  }));
  assert.equal(res.status, 401);
});
