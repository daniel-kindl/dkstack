import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";

const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".txt": "text/plain",
  ".png": "image/png",
};

// Read a file below the public folder for a URL path like "/files/a.css".
export async function serveFile(publicDir, urlPath) {
  const name = decodeURIComponent(urlPath.slice("/files/".length));
  const file = join(publicDir, name);
  try {
    const body = await readFile(file);
    const type = TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
    return { status: 200, type, body };
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "EISDIR") {
      return { status: 404, type: "text/plain", body: "not found" };
    }
    throw err;
  }
}
