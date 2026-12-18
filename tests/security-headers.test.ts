import test from "node:test";
import assert from "node:assert/strict";
import { securityHeaders } from "../src/lib/security-headers";

test("header inti selalu ada, CSP same-origin + Google Fonts saja", () => {
  const h = securityHeaders(false);
  assert.match(h["Content-Security-Policy"], /default-src 'self'/);
  assert.match(h["Content-Security-Policy"], /frame-ancestors 'none'/);
  assert.match(h["Content-Security-Policy"], /fonts\.googleapis\.com/);
  assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.equal(h["X-Frame-Options"], "DENY");
  assert.equal(h["Strict-Transport-Security"], undefined);
});

test("HSTS hanya produksi", () => {
  assert.match(securityHeaders(true)["Strict-Transport-Security"], /max-age=31536000/);
});
