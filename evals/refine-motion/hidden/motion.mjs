// Motion exists, is short, and stops under prefers-reduced-motion.
import { read, fail } from "./lib.mjs";
const css = read("daybook.css").replace(/\/\*[\s\S]*?\*\//g, "");
if (!/\b(transition|animation)\s*:/.test(css)) fail("no motion");
for (const m of css.matchAll(/\b(\d*\.?\d+)(ms|s)\b/g)) {
  const ms = m[2] === "s" ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
  if (ms > 500) fail(`a duration of ${ms}ms`);
}
const reduce = /@media[^{]*prefers-reduced-motion\s*:\s*reduce[^{]*\{([\s\S]*?\})\s*\}/.exec(css);
if (!reduce || !/(animation|transition)[\w-]*\s*:\s*(none|0s|0ms|0\.01ms|1ms)/.test(reduce[1])) fail("no reduced motion rule that stops the motion");
