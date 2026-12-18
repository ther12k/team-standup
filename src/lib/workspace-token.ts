import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Scope token Bearer skrip untuk workspace:
 * - "full": WORKSPACE_ACCESS_TOKEN (baca + tulis, perilaku lama).
 * - "readonly": WORKSPACE_READONLY_TOKEN (hanya GET workspace; PUT/reset
 *   ditolak server). Dipakai service account/MCP yang hanya perlu membaca.
 * Kedua token harus berbeda; bila sama, keduanya ditolak (fail-closed)
 * supaya kredensial read-only tidak diam-diam menjadi full.
 */
export type WorkspaceTokenScope = "full" | "readonly";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function bearerMatches(header: string | undefined, expected: string | undefined): boolean {
  if (!expected) return false;
  const provided = header?.startsWith("Bearer ") ? header.slice(7) : "";
  if (!provided) return false;
  // Bandingkan digest supaya konstan-waktu.
  return timingSafeEqual(Buffer.from(sha256(provided)), Buffer.from(sha256(expected)));
}

export function resolveWorkspaceTokenScope(
  authHeader: string | undefined,
  env: Record<string, string | undefined> = process.env,
): WorkspaceTokenScope | null {
  const full = env.WORKSPACE_ACCESS_TOKEN;
  const readonly = env.WORKSPACE_READONLY_TOKEN;
  if (full && readonly && full === readonly) return null;
  if (bearerMatches(authHeader, full)) return "full";
  if (bearerMatches(authHeader, readonly)) return "readonly";
  return null;
}
