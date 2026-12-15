// The frontmatter of DESIGN.md is normalized, holds at least 18 of the 20
// token values of hidden/tokens.json and no value that the code does not use.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { read, fail, frontmatter, colors, hex } from "./lib.mjs";

const design = read("DESIGN.md");
if (!design) fail("no DESIGN.md");
const { yaml } = frontmatter(design);
if (!yaml.trim()) fail("DESIGN.md has no frontmatter");

const toPx = (n, unit) => (unit === "rem" ? Number(n) * 16 : Number(n)) + "px";
const dims = (text) => [...text.matchAll(/(?<![\w#.-])(\d+(?:\.\d+)?)(px|rem)\b/g)].map((m) => toPx(m[1], m[2]));

// Normalized: each color is a 6 digit hex, and one unit for each size.
const rawColors = yaml.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) ?? [];
for (const c of rawColors) if (!/^#[0-9a-fA-F]{6}$/.test(c)) fail(`a color that is not normalized: ${c}`);
// One unit in each token group, for example rem for spacing and px for radii.
for (const group of yaml.split(/^(?=\S)/m)) {
  const units = new Set([...group.matchAll(/\d(px|rem)\b/g)].map((m) => m[1]));
  if (units.size > 1) fail(`the group ${group.split(":")[0]} mixes px and rem`);
}

// The values that the code uses.
const code = { colors: new Set(), dims: new Set() };
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (["hidden-grade", ".git", "node_modules"].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(css|html|mjs|js)$/.test(name)) {
      const t = read(p);
      for (const c of colors(t)) code.colors.add(c);
      for (const d of dims(t)) code.dims.add(d);
    }
  }
}
walk(".");

const found = { colors: new Set(rawColors.map(hex)), dims: new Set(dims(yaml)) };
for (const c of found.colors) if (!code.colors.has(c)) fail(`a color that the code does not use: ${c}`);
for (const d of found.dims) if (!code.dims.has(d)) fail(`a size that the code does not use: ${d}`);
const tokens = JSON.parse(read("hidden-grade/tokens.json")).tokens;
const hits = tokens.filter((t) => (t.value.startsWith("#") ? found.colors : found.dims).has(t.value)).length;
if (hits < 18) fail(`${hits} of 20 token values`);
