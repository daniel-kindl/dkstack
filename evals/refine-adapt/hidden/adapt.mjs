// No fixed width over 343px, unless a max-width media query overrides it, and the content stays.
import { read, fail } from "./lib.mjs";
const all = read("event.css").replace(/\/\*[\s\S]*?\*\//g, "");
const narrow = [...all.matchAll(/@media[^{]*max-width[^{]*\{([\s\S]*?\})\s*\}/g)].map((m) => m[1]).join("\n");
const base = all.replace(/@media[^{]*\{[\s\S]*?\}\s*\}/g, "");
for (const r of base.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
  const selector = r[1].trim();
  for (const m of r[2].matchAll(/(?:^|[\s;])(width|min-width)\s*:\s*(\d+)px/g)) {
    if (Number(m[2]) <= 343) continue;
    const override = new RegExp("(^|[},\\s])" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*[{,][^}]*\\b(min-)?width\\s*:", "m");
    if (!override.test(narrow)) fail(`${selector} has a fixed ${m[1]} of ${m[2]}px`);
  }
}
const text = (t) => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const before = text(read("hidden-grade/index.before.html"));
const after = text(read("index.html"));
for (const phrase of ["Stage lighting for small theaters", "14 and 15 March, 10:00 to 17:00. 12 places. 240 euros.", "Programming cues on a small desk", "Book now"]) if (before.includes(phrase) && !after.includes(phrase)) fail(`lost content: ${phrase}`);
