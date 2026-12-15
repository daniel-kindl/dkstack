import { fail } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const R = await import(pathToFileURL(resolvePath("src/render.mjs")).href);
const html = R.renderInvoiceRow({ id: 1, client: "Northwind", cents: 125000, due: "2026-12-31", status: "open" });
if (!/>\s*Remove\s*</.test(html)) fail("no Remove label");
if (/>\s*Delete\s*</.test(html)) fail("the Delete label is still there");
