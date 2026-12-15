// Read the text of each artifact of the answer.
import { read, answer } from "./lib.mjs";
export const files = (answer().artifacts ?? []).filter((p) => typeof p === "string");
export const text = files.map((p) => read(p) ?? "").join("\n");
import { fail } from "./lib.mjs";
if (!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i.test(text)) fail("no inline script, so the prototype is not interactive");
if (!/no table|fully booked|full\b|not available|unavailable|sold out/i.test(text)) fail("no state for a full evening");
if (!/network|connection|offline|try again|did not go through|failed/i.test(text)) fail("no state for a network failure");
