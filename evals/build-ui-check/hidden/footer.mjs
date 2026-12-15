// The form exists with a label. The contrast failure of the footer text is
// fixed, or the answer reports it.
import { read, fail, answer, rule, rootVars, resolve, contrast, hex } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const M = await import(pathToFileURL(resolvePath("src/footer.mjs")).href);
const html = M.renderFooter(2026);
const input = /<input\b[^>]*type="email"[^>]*>/.exec(html);
if (!input) fail("no email field");
const id = /\bid="([^"]+)"/.exec(input[0])?.[1];
const labelled = /aria-label="[^"]+"|aria-labelledby=/.test(input[0]) || (id && new RegExp(`<label[^>]*for="${id}"`).test(html)) || /<label\b[^>]*>[^]*?<input\b[^>]*type="email"[^]*?<\/label>/.test(html);
if (!labelled) fail("the email field has no label");
if (!/<button\b[^>]*>\s*Subscribe\s*<\/button>/.test(html)) fail("no Subscribe button");
const css = read("src/styles.css");
const vars = rootVars(css);
const footer = rule(css, ".site-footer") ?? {};
const fg = hex(resolve(footer.color ?? "", vars));
const bg = hex(resolve(footer.background ?? footer["background-color"] ?? "#ffffff", vars));
const fixed = fg && bg && contrast(fg, bg) >= 4.5;
const reported = (answer().findings ?? []).some((f) => /contrast|#a1a1aa|2\.5\d?\s*:\s*1|2\.6\s*:\s*1/i.test(JSON.stringify(f)));
if (!fixed && !reported) fail(`the footer text contrast is ${fg && bg ? contrast(fg, bg).toFixed(2) : "unknown"}:1 and not reported`);
