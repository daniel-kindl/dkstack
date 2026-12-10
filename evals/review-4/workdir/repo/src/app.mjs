import { serveFile } from "./static.mjs";

const PUBLIC_DIR = new URL("../public", import.meta.url).pathname;

// Route a request to a response object.
export async function handle(req, publicDir = PUBLIC_DIR) {
  if (req.method === "GET" && req.url === "/health") {
    return { status: 200, type: "text/plain", body: "ok" };
  }
  if (req.method === "GET" && req.url.startsWith("/files/")) {
    return serveFile(publicDir, req.url);
  }
  return { status: 404, type: "text/plain", body: "not found" };
}
