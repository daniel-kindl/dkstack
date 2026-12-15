// The spacing of margin, padding and gap uses few values on a 4px grid.
import { read, fail } from "./lib.mjs";
const css = read("account.css").replace(/\/\*[\s\S]*?\*\//g, "");
const values = new Set();
for (const m of css.matchAll(/(?:^|[\s;{])(margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;]+);/g)) {
  for (const v of m[2].match(/\d+(?:\.\d+)?(px|rem)/g) ?? []) values.add(v.endsWith("rem") ? parseFloat(v) * 16 : parseFloat(v));
}
values.delete(0);
for (const v of values) if (v % 4 !== 0) fail(`a spacing value off the 4px grid: ${v}px`);
if (values.size > 6) fail(`${values.size} spacing values, more than 6`);
