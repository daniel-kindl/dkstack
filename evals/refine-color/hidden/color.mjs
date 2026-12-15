// Failed deploys stand out from passed ones, and the page uses few hues.
import { read, fail, rule, rootVars, resolve, hex } from "./lib.mjs";
const css = read("dashboard.css");
const vars = rootVars(css);
const get = (sel, prop) => hex(resolve((rule(css, sel) ?? {})[prop] ?? "", vars) || "#ffffff")?.slice(0, 7);
const failed = [get(".status-failed", "color"), get(".status-failed", "background")].join();
const passed = [get(".status-passed", "color"), get(".status-passed", "background")].join();
if (failed === passed) fail("failed and passed deploys look the same");
const hueOf = (c) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 0.12) return null;
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  return Math.round(((h * 60 + 360) % 360) / 30);
};
const hues = new Set((css.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((c) => hueOf(c.toLowerCase())).filter((h) => h !== null));
if (hues.size > 4) fail(`${hues.size} hue families, too loud`);
