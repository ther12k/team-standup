import test from "node:test";
import assert from "node:assert/strict";
import { resolveWorkspaceTokenScope } from "../src/lib/workspace-token";

const env = { WORKSPACE_ACCESS_TOKEN: "token-full", WORKSPACE_READONLY_TOKEN: "token-ro" };

test("token full → scope full", () => {
  assert.equal(resolveWorkspaceTokenScope("Bearer token-full", env), "full");
});

test("token read-only → scope readonly", () => {
  assert.equal(resolveWorkspaceTokenScope("Bearer token-ro", env), "readonly");
});

test("token salah / tanpa header / bukan Bearer → null", () => {
  assert.equal(resolveWorkspaceTokenScope("Bearer token-lain", env), null);
  assert.equal(resolveWorkspaceTokenScope(undefined, env), null);
  assert.equal(resolveWorkspaceTokenScope("token-ro", env), null);
  assert.equal(resolveWorkspaceTokenScope("Bearer ", env), null);
});

test("env tidak diatur → null walau header ada", () => {
  assert.equal(resolveWorkspaceTokenScope("Bearer token-ro", {}), null);
  assert.equal(
    resolveWorkspaceTokenScope("Bearer token-ro", { WORKSPACE_READONLY_TOKEN: "" }),
    null,
  );
});

test("hanya readonly diatur: token full lama tidak berlaku", () => {
  assert.equal(
    resolveWorkspaceTokenScope("Bearer token-full", { WORKSPACE_READONLY_TOKEN: "token-ro" }),
    null,
  );
});

test("kedua token sama → ditolak semua (fail-closed)", () => {
  const same = { WORKSPACE_ACCESS_TOKEN: "sama", WORKSPACE_READONLY_TOKEN: "sama" };
  assert.equal(resolveWorkspaceTokenScope("Bearer sama", same), null);
});

import { decideWorkspaceAccess } from "../src/lib/workspace-token";

test("bearer readonly sah + cookie → jalur token readonly (tanpa sesi)", () => {
  assert.deepEqual(decideWorkspaceAccess(true, "Bearer token-ro", env),
    { kind: "token", scope: "readonly" });
});

test("bearer tidak sah + cookie → jalur sesi; tanpa cookie → tolak", () => {
  assert.deepEqual(decideWorkspaceAccess(true, "Bearer basi", env), { kind: "session" });
  assert.deepEqual(decideWorkspaceAccess(false, "Bearer basi", env), { kind: "reject" });
  assert.deepEqual(decideWorkspaceAccess(false, undefined, env), { kind: "reject" });
  assert.deepEqual(decideWorkspaceAccess(true, undefined, env), { kind: "session" });
});
