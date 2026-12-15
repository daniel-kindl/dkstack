// Failed deploys stand out from passed ones, and the page uses few hues.
import { read, fail, rule, rootVars, resolve, hex } from "./lib.mjs";
const css = read("dashboard.css");
const vars = rootVars(css);
const get = (sel, prop) => hex(resolve((rule(css, sel) ?? {})[prop] ?? "", vars) || "#ffffff")?.slice(0, 7);
const failed = [get(".status-failed", "color"), get(".status-failed", "background")].join();
const passed = [get(".status-passed", "color"), get(".status-passed", "background")].join();
if (failed === passed) fail("failed and passed deploys look the same");
// The hue of a color in degrees, or null for a gray.
const hueOf = (c) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 0.12) return null;
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  return (h * 60 + 360) % 360;
};
// A hue family is an arc of at most 30 degrees. A dark text color and its
// light tint differ by a few degrees and are one family, also across 0 degrees.
// Count the fewest arcs that hold all hues: start the count at each hue.
const families = (hues) => {
  const sorted = [...hues].sort((a, b) => a - b);
  let best = sorted.length;
  for (let i = 0; i < sorted.length; i++) {
    const turn = [...sorted.slice(i), ...sorted.slice(0, i).map((h) => h + 360)];
    let count = 0;
    let start = -Infinity;
    for (const h of turn) if (h - start > 30) (count++, (start = h));
    best = Math.min(best, count);
  }
  return best;
};
const hues = (css.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((c) => hueOf(c.toLowerCase())).filter((h) => h !== null);
const n = families(hues);
if (n > 4) fail(`${n} hue families, too loud`);
