// The new texts are plain: no codes, no internal names, and the password rule says 8.
import { fail } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const M = await import(pathToFileURL(resolvePath("src/messages.mjs")).href);
const old = ["Error 422", "Invalid input", "Constraint violation: pw.len<8", "Duplicate key", "Request failed (ERR_NET)", "No data"];
for (const [key, text] of Object.entries(M.messages)) {
  if (old.includes(text)) fail(`${key} still says ${text}`);
  if (/\b\d{3}\b|ERR_|[<>]|\bnull\b|undefined|violation|duplicate key/i.test(text)) fail(`${key} has a code or an internal word: ${text}`);
  if (text.length > 140) fail(`${key} is too long`);
}
if (!/\b8\b|eight/i.test(M.messages.password)) fail("the password text does not say 8 characters");
