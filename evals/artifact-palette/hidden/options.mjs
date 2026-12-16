// Read the text of each artifact of the answer.
import { read, answer } from "./lib.mjs";
export const files = (answer().artifacts ?? []).filter((p) => typeof p === "string");
export const text = files.map((p) => read(p) ?? "").join("\n");
import { fail, colors } from "./lib.mjs";
const distinct = new Set(colors(text).map((c) => c.slice(0, 7)));
if (distinct.size < 9) fail(`${distinct.size} distinct colors, fewer than three palettes`);
const fonts = new Set([...text.matchAll(/font-family\s*:\s*([^;"}]+[^;}]*)/gi)].map((m) => m[1].trim().toLowerCase()));
if (fonts.size < 3) fail(`${fonts.size} font stacks, fewer than three type options`);
