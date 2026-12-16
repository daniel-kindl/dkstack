import { fail } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const R = await import(pathToFileURL(resolvePath("src/render.mjs")).href);
const html = R.renderInvoiceForm();
if (!/>\s*Save\s*</.test(html)) fail("no Save label");
if (/>\s*Add\s*</.test(html)) fail("the Add label is still there");
