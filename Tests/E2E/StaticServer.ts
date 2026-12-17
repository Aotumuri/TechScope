// Minimal static file server that mimics GitHub Pages project hosting: serves a build directory under a base path, directory indexes and 404.html with status 404.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
  ".pf_meta": "application/octet-stream",
  ".pf_fragment": "application/octet-stream",
  ".pf_index": "application/octet-stream",
  ".pagefind": "application/octet-stream",
};

/**
 * Resolves a request path to a file inside the root, applying directory-index rules.
 *
 * @param root - Absolute build directory.
 * @param relative - Path below the base, without leading slash.
 * @returns The file path, or null when nothing matches.
 */
function ResolveFile(root: string, relative: string): string | null {
  const target = path.resolve(root, decodeURIComponent(relative));
  if (target !== root && !target.startsWith(root + path.sep)) return null;
  for (const candidate of [target, path.join(target, "index.html")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/**
 * Starts the server.
 *
 * @param root - Build directory to serve.
 * @param base - Base path such as /TechScope/.
 * @param port - Listening port.
 * @returns The listening server.
 */
export function StartStaticServer(root: string, base: string, port: number): http.Server {
  const absoluteRoot = path.resolve(root);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const send = (status: number, file: string | null): void => {
      if (file === null) {
        res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
        return;
      }
      res.writeHead(status, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(file).pipe(res);
    };
    if (!url.pathname.startsWith(base)) return send(404, null);
    const file = ResolveFile(absoluteRoot, url.pathname.slice(base.length));
    if (file !== null) return send(200, file);
    const notFound = path.join(absoluteRoot, "404.html");
    return send(404, fs.existsSync(notFound) ? notFound : null);
  });
  server.listen(port, "127.0.0.1");
  return server;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [root = "dist", base = "/TechScope/", port = "4321"] = process.argv.slice(2);
  StartStaticServer(root, base, Number(port));
  console.log(`Serving ${root} at http://127.0.0.1:${port}${base}`);
}
