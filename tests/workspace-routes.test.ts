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

const { createWorkspaceRoutes } = await import("../src/server/routes/workspace");
const { WorkspaceError } = await import("../src/lib/workspace-server");

function fixtureRoutes(readOnlyImpl: () => Promise<never> | Promise<{ state: never; revision: number }>) {
  const calls: string[] = [];
  const routes = createWorkspaceRoutes({
    getWorkspace: async () => { calls.push("get"); throw new Error("tidak boleh dipanggil"); },
    getWorkspaceReadOnly: async () => { calls.push("getReadOnly"); return readOnlyImpl(); },
    saveWorkspace: async () => { calls.push("save"); throw new Error("tidak boleh dipanggil"); },
    resetWorkspace: async () => { calls.push("reset"); throw new Error("tidak boleh dipanggil"); },
  } as never);
  return { routes, calls };
}

test("GET read-only sukses: state/revisi persis, no-store, hanya jalur readonly", async () => {
  const state = { version: 1, members: [], tasks: [], entries: [], imports: [] };
  const { routes, calls } = fixtureRoutes(async () => ({ state, revision: 9 }) as never);
  const res = await routes.handle(new Request("http://localhost/api/workspace/", { headers: ro }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await res.json(), { state, revision: 9 });
  assert.deepEqual(calls, ["getReadOnly"]);
});

test("GET read-only cold-start: 503 tanpa bootstrap/jalur tulis", async () => {
  const { routes, calls } = fixtureRoutes(async () => {
    throw new WorkspaceError("Workspace belum diinisialisasi.", 503);
  });
  const res = await routes.handle(new Request("http://localhost/api/workspace/", { headers: ro }));
  assert.equal(res.status, 503);
  assert.deepEqual(calls, ["getReadOnly"]);
});
