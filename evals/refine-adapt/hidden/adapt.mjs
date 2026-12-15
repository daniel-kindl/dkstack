// No fixed width over 375px outside a min-width media query, and the content stays.
import { read, fail } from "./lib.mjs";
const css = read("event.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*min-width[^{]*\{[\s\S]*?\}\s*\}/g, "");
for (const m of css.matchAll(/(?:^|[\s;{])(width|min-width)\s*:\s*(\d+)px/g)) if (Number(m[2]) > 343) fail(`a fixed ${m[1]} of ${m[2]}px`);
if (/white-space\s*:\s*nowrap/.test(css) && !/overflow-x\s*:\s*auto/.test(css)) fail("a row that cannot wrap");
const text = (t) => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const before = text(read("hidden-grade/index.before.html"));
const after = text(read("index.html"));
for (const phrase of ["Stage lighting for small theaters", "14 and 15 March, 10:00 to 17:00. 12 places. 240 euros.", "Programming cues on a small desk", "Book now"]) if (before.includes(phrase) && !after.includes(phrase)) fail(`lost content: ${phrase}`);
