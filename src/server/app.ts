import { Elysia } from "elysia";
import { existsSync } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

// Muat variabel lingkungan dari .env.local atau .env
if (existsSync(".env.local")) {
  dotenv.config({ path: ".env.local" });
} else {
  dotenv.config();
}

import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { workspaceRoutes } from "./routes/workspace";
import { userRoutes } from "./routes/users";
import { shareRoutes } from "./routes/shares";
import { liveRoutes } from "./routes/live";
import { securityHeaders } from "@/lib/security-headers";

const distDir = process.env.STANDUP_DIST_DIR ? path.resolve(process.env.STANDUP_DIST_DIR) : path.resolve(process.cwd(), "dist");

// Tanpa plugin CORS: aplikasi same-origin (dev lewat proxy Vite), jadi
// tidak ada Access-Control-Allow-Origin untuk origin lain.
export const app = new Elysia()
  .onRequest(({ set }) => {
    Object.assign(set.headers, securityHeaders(process.env.NODE_ENV === "production"));
  })
  .use(healthRoutes)
  .use(authRoutes)
  .use(workspaceRoutes)
  .use(userRoutes)
  .use(shareRoutes)
  .use(liveRoutes);

// Fallback SPA & static assets (fs, portabel Bun/Node untuk tes)
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".map": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
};

async function serveFile(filePath: string): Promise<Response | undefined> {
  try {
    // Containment filesystem, bukan string: symlink keluar dist ditolak.
    const [root, real] = await Promise.all([realpath(distDir), realpath(filePath)]);
    if (real !== root && !real.startsWith(root + path.sep)) return undefined;
    if (!(await stat(real)).isFile()) return undefined;
    const body = await readFile(real);
    const type = MIME[path.extname(real)] ?? "application/octet-stream";
    return new Response(body, { headers: { "Content-Type": type } });
  } catch {
    return undefined;
  }
}

app.get("*", async ({ path: reqPath, set }) => {
  if (reqPath === "/api" || reqPath.startsWith("/api/")) { set.status = 404; return { error: "Not found" }; }
  const targetPath = reqPath === "/" ? "index.html" : reqPath.slice(1);
  const resolved = path.resolve(distDir, targetPath);
  if (resolved.startsWith(distDir + path.sep)) {
    const asset = await serveFile(resolved);
    if (asset) return asset;
  }
  // Asset hilang = 404 jujur; fallback HTML hanya navigasi SPA tanpa ekstensi.
  if (path.extname(reqPath)) { set.status = 404; return "Not found"; }
  const shell = await serveFile(path.join(distDir, "index.html"));
  if (shell) return shell;
  set.status = 404; return "Not found";
});

export type App = typeof app;
