import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "production";
process.env.STANDUP_DIST_DIR = "tests/fixtures/spa";
process.env.DATABASE_URL = "postgresql://nobody:nobody@127.0.0.1:1/none";

const { app } = await import("../src/server/app");

function assertHeaders(res: Response) {
  assert.match(res.headers.get("content-security-policy") ?? "", /default-src 'self'/);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  assert.equal(res.headers.get("strict-transport-security"), "max-age=31536000");
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.equal(res.headers.get("access-control-allow-credentials"), null);
}

test("SPA deep link: header keamanan, tanpa CORS", async () => {
  const res = await app.handle(new Request("http://localhost/laporan/abc", {
    headers: { origin: "https://evil.example" },
  }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await res.text(), /id="root"/);
  assertHeaders(res);
});

test("static asset JS: MIME tepat + header", async () => {
  const res = await app.handle(new Request("http://localhost/assets/app.js"));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /javascript/);
  assertHeaders(res);
});

test("API error: header keamanan, tanpa CORS", async () => {
  const res = await app.handle(new Request("http://localhost/api/workspace", {
    headers: { origin: "https://evil.example" },
  }));
  assert.equal(res.status, 401);
  assertHeaders(res);
});

test("OPTIONS origin asing: tanpa ACAO/ACAC", async () => {
  const res = await app.handle(new Request("http://localhost/api/workspace", {
    method: "OPTIONS",
    headers: {
      origin: "https://evil.example",
      "access-control-request-method": "GET",
    },
  }));
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.equal(res.headers.get("access-control-allow-credentials"), null);
});

test("asset hilang 404, bukan HTML 200", async () => {
  const res = await app.handle(new Request("http://localhost/assets/tidak-ada.js"));
  assert.equal(res.status, 404);
  assertHeaders(res);
});

test("traversal keluar dist ditolak", async () => {
  const res = await app.handle(new Request("http://localhost/%2e%2e/package.json"));
  assert.notEqual(res.status, 200);
});

test("symlink asset keluar dist ditolak 404", async () => {
  const { symlink, rm } = await import("node:fs/promises");
  const link = "tests/fixtures/spa/assets/escape.js";
  await rm(link, { force: true });
  await symlink("../../../../package.json", link);
  try {
    const res = await app.handle(new Request("http://localhost/assets/escape.js"));
    assert.equal(res.status, 404);
  } finally {
    await rm(link, { force: true });
  }
});

test("/api persis 404 JSON, bukan shell SPA", async () => {
  const res = await app.handle(new Request("http://localhost/api"));
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type") ?? "", /json/);
});
