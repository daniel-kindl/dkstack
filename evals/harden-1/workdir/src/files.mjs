import { resolve } from "node:path";

// Give the full path of an uploaded file. The name comes from a URL, so it can be percent-encoded.
export function resolveUpload(base, name) {
  const decoded = decodeURIComponent(name);
  return resolve(base, decoded);
}
