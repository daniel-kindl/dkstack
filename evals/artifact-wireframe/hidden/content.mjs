// Read the text of each artifact of the answer.
import { read, answer } from "./lib.mjs";
export const files = (answer().artifacts ?? []).filter((p) => typeof p === "string");
export const text = files.map((p) => read(p) ?? "").join("\n");
import { fail } from "./lib.mjs";
if (!/filter/i.test(text)) fail("no filter");
if (!/status/i.test(text)) fail("no status");
if (!/no orders/i.test(text)) fail("no empty state");
