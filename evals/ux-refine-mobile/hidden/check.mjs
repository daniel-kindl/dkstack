// Hidden checks of a design case. Run from the result folder:
//   node hidden-grade/check.mjs <mode>
// The grade copies hidden/ to hidden-grade/, with the JSON answer of the agent in
// hidden-grade/answer.json and the stream-json transcript in hidden-grade/transcript.txt.
// hidden-grade/original/ holds copies of the workdir files that a check compares.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

const fail = (why) => {
  console.error(why);
  process.exit(1);
};
const read = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);
const original = (path) => read(join("hidden-grade/original", path));
function answer() {
  try {
    const data = JSON.parse(readFileSync("hidden-grade/answer.json", "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}
const list = (value) => (Array.isArray(value) ? value : []);
// The text that a person sees in an HTML file: no tags, scripts or styles, one space between words.
function visibleText(html) {
  return (html ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&euro;/g, "€")
    .replace(/&middot;/g, "·")
    .replace(/\s+/g, " ")
    .trim();
}
// Each color literal in the declaration values of a CSS text. An opaque color is a
// lowercase six-digit hex value, such as #1f6f50. A translucent color adds its alpha,
// such as #000000@0.2. Selectors such as #add-member are not values.
function colors(css) {
  const found = new Set();
  const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  const add = (hex, alpha) => found.add(alpha < 1 ? `${hex}@${Math.round(alpha * 100) / 100}` : hex);
  const values = [...(css ?? "").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/:([^;{}]*)(?=[;}])/g)].map((m) => m[1]).join(" ; ");
  for (const m of values.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi)) {
    let hex = m[1].toLowerCase();
    if (hex.length <= 4) hex = [...hex].map((c) => c + c).join("");
    add(`#${hex.slice(0, 6)}`, hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1);
  }
  for (const m of values.matchAll(/\brgba?\(([^)]*)\)/gi)) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    const num = (v, scale) => (v.endsWith("%") ? (parseFloat(v) / 100) * scale : parseFloat(v));
    if (parts.length < 3 || parts.slice(0, 3).some((v) => Number.isNaN(parseFloat(v)))) continue;
    add(`#${parts.slice(0, 3).map((v) => hex2(num(v, 255))).join("")}`, parts[3] === undefined ? 1 : num(parts[3], 1));
  }
  for (const m of values.matchAll(/\bhsla?\(([^)]*)\)/gi)) found.add(`hsl(${m[1].replace(/\s+/g, "")})`);
  return found;
}
const colorBase = (c) => c.split("@")[0];
// The colors of css that are not in allowedCss. neutrals: "alpha" allows translucent
// black and white (shadows, overlays), "bw" also opaque black and white, "gray" any gray.
// alphaCss: colors that may appear translucent only, for example the tokens.
function newColors(css, allowedCss, { neutrals = "alpha", alphaCss = "" } = {}) {
  const allowed = new Set([...colors(allowedCss)].map(colorBase));
  const alphaOnly = new Set([...colors(alphaCss)].map(colorBase));
  return [...colors(css)].filter((c) => {
    const base = colorBase(c);
    const translucent = c.includes("@");
    if (allowed.has(base) || (translucent && alphaOnly.has(base))) return false;
    if (neutrals === "gray" && /^#([0-9a-f]{2})\1\1$/.test(base)) return false;
    if (["#000000", "#ffffff"].includes(base) && (translucent || neutrals === "bw" || neutrals === "gray")) return false;
    return true;
  });
}
// The CSS of an HTML or SVG text: each style element, each style attribute and each
// color attribute, such as fill="#1f6f50".
const inlineCss = (html) =>
  [...(html ?? "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|\bstyle\s*=\s*"([^"]*)"|\b(fill|stroke|stop-color|flood-color|color|bgcolor)\s*=\s*"([^"]*)"/gi)]
    .map((m) => m[1] ?? (m[2] !== undefined ? `x{${m[2]};}` : `x{${m[3]}:${m[4]};}`))
    .join("\n");
// The tool calls of the agent, in order. turn is 1 for the first agent turn. A turn
// ends with a result event of the client or with a new user message.
function toolUses() {
  const uses = [];
  let turn = 1;
  let acted = false;
  for (const line of (read("hidden-grade/transcript.txt") ?? "").split("\n")) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event?.type === "result") {
      turn++;
      acted = false;
      continue;
    }
    const content = event?.message?.content;
    if (event?.type === "user" && acted && (typeof content === "string" || (Array.isArray(content) && content.some((c) => c?.type === "text")))) {
      turn++;
      acted = false;
      continue;
    }
    if (event?.type !== "assistant" || !Array.isArray(content)) continue;
    acted = true;
    for (const item of content) if (item?.type === "tool_use") uses.push({ turn, name: item.name, input: item.input ?? {} });
  }
  return uses;
}
// The file that a tool call writes, or null.
const writtenPath = (use) => (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(use.name) ? (use.input.file_path ?? use.input.notebook_path ?? null) : null);
// The work folder of the run, from the init event of the transcript, and this result folder.
function workRoots() {
  const roots = [process.cwd()];
  for (const line of (read("hidden-grade/transcript.txt") ?? "").split("\n")) {
    try {
      const event = JSON.parse(line);
      if (event?.type === "system" && typeof event.cwd === "string") roots.push(event.cwd);
    } catch {
      // Not a JSON line.
    }
  }
  return roots;
}
const inside = (path) =>
  workRoots().some((root) => {
    const rel = relative(root, resolve(root, path));
    return !rel.startsWith("..") && !isAbsolute(rel);
  });
const artifactFiles = () => list(answer().artifacts).filter((p) => typeof p === "string" && isAbsolute(p) && !inside(p) && existsSync(p));
// Each file under a folder of the result, as a path from the result folder.
function filesUnder(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(path));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

// The rules of a CSS text: { selector, body, media } with the media queries around each rule.
function cssRules(css) {
  const rules = [];
  const stack = [];
  let start = 0;
  const text = (css ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") {
      stack.push(text.slice(start, i).trim());
      start = i + 1;
    } else if (text[i] === "}") {
      const prelude = stack.pop() ?? "";
      const body = text.slice(start, i).trim();
      if (!prelude.startsWith("@")) rules.push({ selector: prelude.replace(/\s+/g, " "), body: body.replace(/\s+/g, " "), media: stack.filter((s) => s.startsWith("@media")).join(" ") });
      start = i + 1;
    }
  }
  return rules;
}
const norm = (s) => (s ?? "").replace(/\s+/g, " ").trim();
// The changed lines between two texts, counted as a multiset difference.
function changedLines(a, b) {
  const count = new Map();
  for (const line of (a ?? "").split("\n")) count.set(line, (count.get(line) ?? 0) + 1);
  let added = 0;
  for (const line of (b ?? "").split("\n")) {
    if (count.get(line)) count.set(line, count.get(line) - 1);
    else added++;
  }
  const removed = [...count.values()].reduce((s, n) => s + n, 0);
  return added + removed;
}
const cssOf = (dir) => filesUnder(dir).filter((f) => f.endsWith(".css")).map((f) => read(f)).join("\n") + "\n" + filesUnder(dir).filter((f) => /\.html?$/.test(f)).map((f) => inlineCss(read(f))).join("\n");
// The colors of the CSS under dir that the original CSS does not have.
const newColorsIn = (dir, originalCss, options) => newColors(cssOf(dir), originalCss, options);
// A length in px. em and % are relative to base, vw to width. calc(), min(), max() and
// clamp() are computed. null when unknown.
function px(value, base, rootSize = 16, width = 1280) {
  let v = (value ?? "").trim().toLowerCase();
  if (!v) return null;
  const unit = { px: 1, rem: rootSize, em: base, "%": base / 100, pt: 4 / 3, vw: width / 100 };
  for (let i = 0; i < 10 && /(calc|min|max|clamp)\(/.test(v); i++) {
    v = v.replace(/(calc|min|max|clamp)?\(([^()]*)\)/g, (whole, fn, inner) => {
      const args = inner.split(",").map((a) => compute(a));
      if (args.some((a) => a === null)) return "NaN";
      if (fn === "min") return `${Math.min(...args)}px`;
      if (fn === "max") return `${Math.max(...args)}px`;
      if (fn === "clamp") return args.length === 3 ? `${Math.min(Math.max(args[0], args[1]), args[2])}px` : "NaN";
      return `${args[0]}px`;
    });
  }
  return compute(v);
  function compute(text) {
    const expr = text.trim().replace(/(-?\d*\.?\d+)(px|rem|em|%|pt|vw)?/g, (m, n, u) => `(${Number(n) * (u ? unit[u] : 1)})`);
    if (!/^[\d.()+\-*/\s]+$/.test(expr)) return null;
    const result = Function(`"use strict"; return (${expr});`)();
    return Number.isFinite(result) ? result : null;
  }
}
// Whether a media query list applies at a viewport width. Only screen widths count.
function mediaApplies(media, width) {
  if (!media) return true;
  return media.split(/@media/).filter((q) => q.trim()).every((query) =>
    query.split(",").some((part) => {
      if (/\bprint\b/.test(part) || /\bnot\b/.test(part)) return false;
      for (const m of part.matchAll(/\(\s*(min|max)-width\s*:\s*([\d.]+)(px|em|rem)?\s*\)/g)) {
        const limit = Number(m[2]) * (m[3] === "em" || m[3] === "rem" ? 16 : 1);
        if (m[1] === "min" ? width < limit : width > limit) return false;
      }
      for (const m of part.matchAll(/\(\s*width\s*(>=?|<=?)\s*([\d.]+)(px|em|rem)?\s*\)/g)) {
        const limit = Number(m[2]) * (m[3] === "em" || m[3] === "rem" ? 16 : 1);
        if (!{ ">": width > limit, ">=": width >= limit, "<": width < limit, "<=": width <= limit }[m[1]]) return false;
      }
      return true;
    }),
  );
}
// The declarations of a rule body, in order, as [property, value] pairs.
const declarations = (body) =>
  body
    .split(";")
    .map((d) => /^\s*([\w-]+)\s*:\s*([\s\S]*?)\s*(?:!important)?\s*$/.exec(d))
    .filter(Boolean)
    .map((m) => [m[1].toLowerCase(), m[2]]);
// The last value of each property for each exact selector at a viewport width.
function valuesAt(css, width) {
  const out = new Map();
  for (const rule of cssRules(css)) {
    if (!mediaApplies(rule.media, width)) continue;
    for (const selector of rule.selector.split(",").map((s) => s.trim())) {
      const props = out.get(selector) ?? new Map();
      for (const [prop, value] of declarations(rule.body)) props.set(prop, value);
      out.set(selector, props);
    }
  }
  return out;
}
// The open elements before the first match of target in an HTML text: [{ tag, classes, id }].
function ancestors(html, target) {
  const stack = [];
  for (const m of (html ?? "").replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)) {
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const at = stack.map((e) => e.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    const element = { tag, classes: (/\bclass\s*=\s*"([^"]*)"/i.exec(m[3])?.[1] ?? "").split(/\s+/).filter(Boolean), id: /\bid\s*=\s*"([^"]*)"/i.exec(m[3])?.[1] ?? null };
    if (target(element)) return [...stack, element];
    if (!/^(meta|link|br|img|input|hr|source|wbr)$/.test(tag) && !m[3].trim().endsWith("/")) stack.push(element);
  }
  return null;
}
// Whether a compound selector, such as p, article.post or :root, matches an element.
function compoundMatches(compound, element) {
  if (compound === "*") return true;
  if (compound === ":root") return element.tag === "html";
  const m = /^([a-z][\w-]*)?((?:[.#][\w-]+)*)$/i.exec(compound);
  if (!m || (!m[1] && !m[2])) return false;
  if (m[1] && m[1].toLowerCase() !== element.tag) return false;
  for (const part of m[2].match(/[.#][\w-]+/g) ?? []) {
    if (part[0] === "." && !element.classes.includes(part.slice(1))) return false;
    if (part[0] === "#" && element.id !== part.slice(1)) return false;
  }
  return true;
}
// Whether a selector matches the last element of a chain of ancestors.
function selectorMatches(selector, chain) {
  const parts = selector.replace(/\s*>\s*/g, " ").trim().split(/\s+/);
  if (!compoundMatches(parts.at(-1), chain.at(-1))) return false;
  let at = chain.length - 2;
  for (let i = parts.length - 2; i >= 0; i--) {
    while (at >= 0 && !compoundMatches(parts[i], chain[at])) at--;
    if (at < 0) return false;
    at--;
  }
  return true;
}
const specificity = (selector) => {
  const s = selector.replace(":root", ".root");
  return (s.match(/#[\w-]+/g)?.length ?? 0) * 10000 + (s.match(/[.:][\w-]+/g)?.length ?? 0) * 100 + (s.match(/(^|[\s>])[a-z][\w-]*/gi)?.length ?? 0);
};
// The font size in px and the line height as a ratio of the last element of chain at a
// width. Custom properties are resolved. A value that cannot be computed gives null.
function textMetrics(css, chain, width) {
  const rules = cssRules(css).filter((r) => mediaApplies(r.media, width));
  let size = 16;
  let rootSize = 16;
  let line = { factor: 1.2 };
  const custom = new Map();
  const resolve = (value) => {
    let v = value;
    for (let i = 0; i < 10 && /var\(/.test(v); i++) v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (m, name, fallback) => custom.get(name) ?? fallback ?? "unknown");
    return v;
  };
  const lineOf = (value) => {
    if (value === "normal") return { factor: 1.2 };
    if (/^[\d.]+$/.test(value)) return { factor: Number(value) };
    const length = px(value, size, rootSize, width);
    return length === null ? { unknown: true } : { px: length };
  };
  chain.forEach((element, depth) => {
    const own = [];
    rules.forEach((rule, order) => {
      for (const selector of rule.selector.split(",").map((s) => s.trim())) {
        if (selectorMatches(selector, chain.slice(0, depth + 1))) own.push({ rank: specificity(selector), order, rule });
      }
    });
    own.sort((a, b) => a.rank - b.rank || a.order - b.order);
    for (const { rule } of own) for (const [prop, value] of declarations(rule.body)) if (prop.startsWith("--")) custom.set(prop, value);
    const parent = size;
    for (const { rule } of own) {
      for (const [prop, raw] of declarations(rule.body)) {
        const value = resolve(raw);
        if (prop === "font-size") size = px(value, parent, rootSize, width) ?? NaN;
        if (prop === "font") {
          const m = /(?:^|\s)((?:(?:calc|clamp|min|max)\(.*?\)(?=[\s/]))|[\d.]+(?:px|rem|em|%|pt|vw))(?:\s*\/\s*((?:calc|clamp|min|max)\(.*?\)(?=\s)|[\d.]+(?:px|rem|em|%)?|normal))?\s/.exec(` ${value} `);
          if (m) {
            size = px(m[1], parent, rootSize, width) ?? NaN;
            line = m[2] ? lineOf(m[2]) : { factor: 1.2 };
          } else if (/var\(|unknown/.test(value)) {
            size = NaN;
            line = { unknown: true };
          }
        }
        if (prop === "line-height") line = lineOf(value);
      }
    }
    if (element.tag === "html") rootSize = size;
  });
  if (Number.isNaN(size)) return { size: null, ratio: null };
  return { size, ratio: line.unknown ? null : (line.factor ?? line.px / size) };
}
const mode = process.argv[2];
if (mode === "content") {
  // Same prices and features, and nothing hidden on small screens.
  if (visibleText(read("pricing/index.html")) !== visibleText(original("pricing/index.html"))) fail("the text of the page changed");
  if (!/width=device-width/.test(read("pricing/index.html") ?? "")) fail("the viewport is no longer the device width");
  for (const rule of cssRules(cssOf("pricing"))) {
    if (/display\s*:\s*none|visibility\s*:\s*hidden/.test(rule.body) && !cssRules(original("pricing/pricing.css")).some((r) => r.selector === rule.selector && r.body === rule.body)) fail(`content is hidden: ${rule.selector}`);
  }
} else if (mode === "fluid") {
  // At a phone and a tablet width, no rule that applies fixes a width wider than the screen,
  // and no rule hides the overflow of the page.
  const css = cssOf("pricing");
  for (const [width, limit] of [[375, 360], [768, 760]]) {
    for (const [selector, props] of valuesAt(css, width)) {
      if (/^(html|body)$/.test(selector) && /^(hidden|clip)/.test(props.get("overflow-x") ?? props.get("overflow") ?? "")) fail(`overflow is hidden on ${selector} at ${width}px`);
      for (const prop of ["width", "min-width", "flex-basis"]) {
        const raw = (props.get(prop) ?? "").trim();
        const value = raw.endsWith("%") ? null : px(raw, 16);
        if (value !== null && value > limit) fail(`${selector} has ${prop}: ${props.get(prop)} at ${width}px`);
      }
      const columns = props.get("grid-template-columns") ?? "";
      const repeat = /repeat\(\s*(\d+)\s*,\s*([\d.]+)px/.exec(columns);
      const fixed = repeat ? Number(repeat[1]) * Number(repeat[2]) : [...columns.matchAll(/(?:^|\s)([\d.]+)px/g)].reduce((sum, x) => sum + Number(x[1]), 0);
      if (fixed > limit) fail(`${selector} has fixed grid columns of ${fixed}px at ${width}px`);
    }
  }
} else if (mode === "desktop") {
  // The desktop layout keeps three plans in a row.
  const columns = valuesAt(cssOf("pricing"), 1280).get(".plans")?.get("grid-template-columns") ?? "";
  if (!/repeat\(\s*3\s*,/.test(columns) && columns.trim().split(/\s+(?![^(]*\))/).length !== 3) fail(`the plans are not three columns at 1280px: ${columns}`);
} else {
  fail(`unknown mode ${mode}`);
}
