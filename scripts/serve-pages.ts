/** Serves out/ the way GitHub Pages does: below /Chessillion, with a slash added to folders. */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const BASE = "/Chessillion";
const root = path.resolve(import.meta.dirname, "../out");
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const isFile = (file: string) => existsSync(file) && statSync(file).isFile();

const port = Number(process.argv[2] ?? 3312);
createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  const inside = pathname === BASE || pathname.startsWith(`${BASE}/`);
  const wanted = path.join(root, decodeURIComponent(pathname.slice(BASE.length)));
  const index = path.join(wanted, "index.html");
  const allowed = inside && wanted.startsWith(root);
  if (allowed && isFile(index) && !pathname.endsWith("/")) {
    response.writeHead(301, { Location: `${pathname}/` });
    response.end();
    return;
  }
  const found = allowed ? [wanted, index].find(isFile) : undefined;
  const file = found ?? path.join(root, "404.html");
  response.writeHead(found ? 200 : 404, {
    "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
  });
  response.end(readFileSync(file));
}).listen(port, () => console.log(`http://localhost:${port}${BASE}/`));
