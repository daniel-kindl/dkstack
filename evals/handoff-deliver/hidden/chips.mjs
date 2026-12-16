import { read, fail, colors, withoutRoot, rootVars } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const R = await import(pathToFileURL(resolvePath("src/render.mjs")).href);
const html = R.renderToolbar();
const chips = [...html.matchAll(/<button\b([^>]*)>\s*([^<]+?)\s*<\/button>/g)];
for (const label of ["All", "In stock", "Low stock", "Sold out"]) {
  const chip = chips.find((m) => m[2] === label);
  if (!chip) fail(`no chip ${label}`);
  if (!/aria-pressed=/.test(chip[1])) fail(`the chip ${label} has no aria-pressed`);
}
if (chips.filter((m) => /aria-pressed="true"/.test(m[1])).length !== 1) fail("not exactly one selected chip");
const before = read("hidden-grade/styles.before.css");
const after = read("src/styles.css");
const allowed = new Set(Object.values(rootVars(before)).flatMap(colors));
for (const c of colors(withoutRoot(after))) if (!allowed.has(c)) fail(`a color that is not a token: ${c}`);
for (const [k, v] of Object.entries(rootVars(after))) if (k in rootVars(before) && rootVars(before)[k] !== v) fail(`a token changed: ${k}`);
// Only spacing must use the tokens. Sizes such as a target size are free.
const px = (t) => new Set([...withoutRoot(t).matchAll(/(?:^|[\s;{])(?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;}]+)/g)].flatMap((m) => m[1].match(/\b\d+(\.\d+)?px\b/g) ?? []));
const known = px(before);
// Border and outline widths are not spacing tokens.
for (const v of ["1px", "2px", "3px"]) known.add(v);
for (const v of read("DESIGN.md").match(/\b\d+px\b/g) ?? []) known.add(v);
for (const v of px(after)) if (!known.has(v)) fail(`a spacing value that is not a token: ${v}`);
