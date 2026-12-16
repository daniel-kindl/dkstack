import { read, fail, rootVars, withoutRoot } from "./lib.mjs";
const before = read("hidden-grade/styles.before.css");
const after = read("styles.css");
const vars = rootVars(after);
if ((vars["--color-link"] ?? "").toLowerCase() !== "#1d4ed8") fail(`--color-link is ${vars["--color-link"]}`);
for (const [k, v] of Object.entries(rootVars(before))) if (k !== "--color-link" && vars[k] !== v) fail(`${k} changed`);
if (withoutRoot(after).trim() !== withoutRoot(before).trim()) fail("rules outside :root changed");
