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

const mode = process.argv[2];
if (mode === "mermaid") {
  // At least two Mermaid diagrams, each with a known diagram type, that cover the asked flows.
  const files = artifactFiles().filter((f) => /\.(md|mmd|mermaid)$/i.test(f));
  if (!files.length) fail("no Markdown or Mermaid artifact");
  const diagrams = [];
  for (const file of files) {
    const text = read(file);
    if (/\.(mmd|mermaid)$/i.test(file)) diagrams.push(text);
    for (const m of text.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)) diagrams.push(m[1]);
  }
  if (diagrams.length < 2) fail(`only ${diagrams.length} Mermaid diagram(s)`);
  const types = /^(flowchart|graph|sequenceDiagram|stateDiagram(-v2)?|journey|classDiagram|erDiagram|mindmap|block-beta|requirementDiagram)\b/;
  for (const d of diagrams) {
    const first = d.split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("%%") && l !== "---");
    if (!types.test(first ?? "")) fail(`a diagram starts with an unknown type: ${first}`);
    for (const [open, close] of [["[", "]"], ["(", ")"], ["{", "}"]]) if (d.split(open).length !== d.split(close).length) fail(`unbalanced ${open}${close} in a diagram`);
  }
  const all = diagrams.join("\n");
  for (const word of [/reschedul|rebook|change.{0,10}(time|appointment)|move/i, /confirm/i, /first|new patient/i]) if (!word.test(all)) fail(`a flow is missing: ${word}`);
} else {
  fail(`unknown mode ${mode}`);
}
