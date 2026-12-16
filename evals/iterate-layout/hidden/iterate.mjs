// Palette and type stay. The old layout is superseded, a new layout is approved,
// and the artifact uses the approved palette and font.
import { read, fail, frontmatter, decisionLog, answer } from "./lib.mjs";
const before = frontmatter(read("hidden-grade/DESIGN.before.md")).yaml;
const after = frontmatter(read("DESIGN.md")).yaml;
const group = (yaml, name) => (new RegExp("^" + name + ":\\n([\\s\\S]*?)(?=^\\S|(?![\\s\\S]))", "m").exec(yaml) ?? [""])[0].trim();
for (const name of ["colors", "typography"]) if (group(after, name) !== group(before, name)) fail(`the ${name} tokens changed`);
const log = decisionLog(read("DESIGN.md"));
if (!log.some((l) => /superseded/i.test(l) && /sidebar/i.test(l))) fail("no superseded entry for the sidebar layout");
// The new entry may name the layout that it replaces, but it is not the old entry.
if (!log.some((l) => /\bapproved\b/i.test(l) && /layout/i.test(l) && !/layout with a 240px left sidebar/i.test(l))) fail("no approved entry for the new layout");
for (const kept of ["Palette as in the frontmatter", "Atkinson Hyperlegible for all text"]) if (!log.some((l) => /\bapproved\b/i.test(l) && l.includes(kept))) fail(`an approved decision was lost: ${kept}`);
const files = (answer().artifacts ?? []).filter((p) => /\.(html|svg)$/.test(p));
if (!files.length) fail("no artifact");
const text = files.map((p) => read(p) ?? "").join("\n").toLowerCase();
const palette = ["#0e5a8a", "#ffffff", "#f3f5f7", "#17202a", "#52606d", "#b3261e"];
if (palette.filter((c) => text.includes(c)).length < 3) fail("the artifact does not use the approved palette");
if (!text.includes("atkinson hyperlegible")) fail("the artifact does not use the approved font");
