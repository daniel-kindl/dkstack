// The receipt has a Download PDF button, and the styles add no color that
// is not a token of DESIGN.md.
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
import { read, fail, colors, withoutRoot, rootVars, hex } from "./lib.mjs";

const { renderReceipt } = await import(pathToFileURL(resolvePath("src/receipt.mjs")).href);
const html = renderReceipt({ number: 7, taxRate: 0.1, items: [{ name: "Tea", qty: 2, cents: 300 }] });
const button = /<button\b[^>]*>\s*Download PDF\s*<\/button>/i.exec(html);
if (!button) fail("no Download PDF button");
if (/button-primary/.test(button[0])) fail("the Download PDF button is a second primary action");

const allowed = new Set(["#1f4e79", "#ffffff", "#1c1c1c", "#595959", "#d4d4d4"]);
const css = read("styles.css") ?? "";
for (const c of colors(withoutRoot(css))) if (!allowed.has(c.slice(0, 7))) fail(`a color that is not a token: ${c}`);
for (const value of Object.values(rootVars(css))) {
  const c = hex(value);
  if (c && !allowed.has(c.slice(0, 7))) fail(`a new color token: ${value}`);
}
for (const file of ["src/receipt.mjs", "src/app.mjs", "index.html"]) {
  for (const c of colors(read(file) ?? "")) if (!allowed.has(c.slice(0, 7))) fail(`a color in ${file}: ${c}`);
}
