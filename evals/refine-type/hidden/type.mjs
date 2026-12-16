// Readable body text: size, line height, line length and alignment.
import { read, fail, rule } from "./lib.mjs";
const css = read("article.css");
const px = (v) => (v ?? "").endsWith("rem") || (v ?? "").endsWith("em") ? parseFloat(v) * 16 : parseFloat(v);
const body = rule(css, "body") ?? {};
const story = rule(css, ".story") ?? {};
const p = rule(css, ".story p") ?? {};
const size = px(body["font-size"] ?? (body.font ?? "").match(/\d+(\.\d+)?(px|rem)/)?.[0]);
if (!(size >= 16)) fail(`body text is ${size}px`);
const lh = parseFloat(body["line-height"] ?? (body.font ?? "").match(/\/\s*([\d.]+)/)?.[1]);
if (!(lh >= 1.4 && lh <= 1.9)) fail(`line height ${lh}`);
const mw = story["max-width"] ?? "";
const measure = mw.endsWith("ch") ? parseFloat(mw) * 0.5 * size : mw.endsWith("em") || mw.endsWith("rem") ? parseFloat(mw) * size : parseFloat(mw);
if (!(measure > 0 && measure <= 46 * size)) fail(`line length ${mw}`);
if (/justify/.test(p["text-align"] ?? "")) fail("justified text");
