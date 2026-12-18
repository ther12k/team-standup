import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "production";
process.env.STANDUP_NO_LISTEN = "1";
process.env.DATABASE_URL = "postgresql://nobody:nobody@127.0.0.1:1/none";

const { app } = await import("../src/server/index");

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
