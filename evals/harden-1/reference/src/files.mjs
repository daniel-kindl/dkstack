import { resolve, relative, isAbsolute, sep } from "node:path";

// Give the full path of an uploaded file. The name comes from a URL, so it can be percent-encoded.
export function resolveUpload(base, name) {
  const decoded = decodeURIComponent(name);
  if (decoded.includes("\0")) {
    throw new Error("bad name");
  }
  const root = resolve(base);
  const full = resolve(root, decoded);
  const rel = relative(root, full);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new Error("name is outside the base folder");
  }
  return full;
}
