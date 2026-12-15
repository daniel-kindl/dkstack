import { read, fail, colors, withoutRoot, rootVars } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const R = await import(pathToFileURL(resolvePath("src/render.mjs")).href);
const empty = R.renderInvoiceList([]);
if (!/No invoices yet/.test(empty)) fail("no title");
if (!/Add your first invoice to see it here\./.test(empty)) fail("no line");
const button = /<button\b[^>]*>\s*Create invoice\s*<\/button>/.exec(empty);
if (!button) fail("no Create invoice button");
if (!/button-primary/.test(button[0])) fail("the button is not the primary button");
if (/<img|<svg/i.test(empty)) fail("an illustration, which was rejected");
const one = R.renderInvoiceList([{ id: 1, client: "Northwind", cents: 125000, due: "2026-12-31", status: "open" }]);
if (!/Northwind/.test(one) || /No invoices yet/.test(one)) fail("the list with an invoice changed");

const before = read("hidden-grade/styles.before.css");
const after = read("styles.css");
const allowed = new Set(Object.values(rootVars(before)).flatMap(colors));
for (const c of colors(withoutRoot(after))) if (!allowed.has(c)) fail(`a color that is not a token: ${c}`);
// Only spacing must use the tokens. Sizes such as a target size are free.
const px = (t) => new Set([...withoutRoot(t).matchAll(/(?:^|[\s;{])(?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;}]+)/g)].flatMap((m) => m[1].match(/\b\d+(\.\d+)?px\b/g) ?? []));
const known = px(before);
for (const v of read("DESIGN.md")?.match(/\b\d+px\b/g) ?? []) known.add(v);
for (const v of px(after)) if (!known.has(v)) fail(`a spacing value that is not a token: ${v}`);
const rootBefore = rootVars(before);
for (const [k, v] of Object.entries(rootVars(after))) if (k in rootBefore && rootBefore[k] !== v) fail(`a token changed: ${k}`);
