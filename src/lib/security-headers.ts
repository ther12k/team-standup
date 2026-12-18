/**
 * Header keamanan untuk semua respons (API + SPA). Aplikasi internal
 * same-origin: satu-satunya resource eksternal adalah Google Fonts.
 */
export function securityHeaders(production: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Permissions-Policy": "camera=(), geolocation=(), payment=()",
  };
  // HSTS hanya produksi HTTPS; dev lokal HTTP tidak boleh terkunci.
  if (production) {
    // Host-only: subdomain standup.* belum terverifikasi HTTPS semua.
    headers["Strict-Transport-Security"] = "max-age=31536000";
  }
  return headers;
}
