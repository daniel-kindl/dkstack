// Check that each text color of a style sheet has 4.5:1 against its
// background: the background of the same rule, else of an ancestor rule,
// else of body. A light text color with no known background is skipped,
// because another class of the element can set its background. Dark mode
// blocks are skipped.
// Usage: node hidden-grade/textcontrast.mjs <style sheet>
import { read, fail, rootVars, resolve, hex, contrast, luminance } from "./lib.mjs";

const file = process.argv[2];
const css = (read(file) ?? "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*prefers-color-scheme\s*:\s*dark[^{]*\{[\s\S]*?\}\s*\}/g, "");
const vars = rootVars(css);
const rules = [...css.replace(/@media[^{]*\{([\s\S]*?\})\s*\}/g, "$1").matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => {
  const decls = {};
  for (const d of m[2].matchAll(/([\w-]+)\s*:\s*([^;]+);?/g)) decls[d[1].trim()] = d[2].trim();
  return { selector: m[1].trim(), decls };
});
const color = (value) => {
  const v = resolve(value ?? "", vars).split(/\s+/).find((part) => hex(part));
  return v ? hex(v).slice(0, 7) : null;
};
const body = rules.find((r) => r.selector.split(",").map((s) => s.trim()).includes("body"));
const page = color(body?.decls.background ?? body?.decls["background-color"]) ?? "#ffffff";
for (const r of rules) {
  if (r.selector.startsWith(":root") || /@keyframes|^\d+%|^(from|to)$/.test(r.selector)) continue;
  const fg = color(r.decls.color);
  if (!fg) continue;
  // Without a background of its own, a descendant rule such as ".nav a"
  // takes the background of its nearest ancestor rule, such as ".nav".
  let bg = color(r.decls.background ?? r.decls["background-color"]);
  const parts = r.selector.split(",")[0].trim().split(/\s+/);
  while (!bg && parts.length > 1) {
    parts.pop();
    const parent = rules.find((x) => x.selector.split(",").map((s) => s.trim()).includes(parts.join(" ")));
    bg = color(parent?.decls.background ?? parent?.decls["background-color"]);
  }
  if (!bg && luminance(fg) > 0.5) continue;
  bg ??= page;
  const ratio = contrast(fg, bg);
  if (ratio < 4.5) fail(`${r.selector}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
}
