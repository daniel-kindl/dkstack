// Helpers for the hidden checks of a design case. A check runs in a copy of
// the result, with this folder at hidden-grade/. It exits with 0 on a pass.
import { existsSync, readFileSync } from "node:fs";

export function read(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

export function fail(message) {
  console.error(message);
  process.exit(1);
}

// The JSON answer of the run, or an empty object.
export function answer() {
  try {
    return JSON.parse(read("hidden-grade/answer.json") ?? "{}") ?? {};
  } catch {
    return {};
  }
}

// Normalize a CSS color to #rrggbb, or #rrggbbaa when it has alpha. Null when
// the text is not a hex or rgb() color.
export function hex(text) {
  const value = String(text).trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(value);
  if (m) {
    const h = m[1];
    if (h.length === 3 || h.length === 4) return "#" + [...h].map((x) => x + x).join("");
    if (h.length === 6 || h.length === 8) return "#" + h;
    return null;
  }
  m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(value);
  if (!m) return null;
  const parts = [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0"));
  if (m[4] !== undefined && m[4] !== "1" && m[4] !== "100%") {
    const a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
    parts.push(Math.round(a * 255).toString(16).padStart(2, "0"));
  }
  return "#" + parts.join("");
}

// Each hex or rgb() color literal in a text, normalized.
export function colors(text) {
  const found = String(text).match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) ?? [];
  return found.map(hex).filter(Boolean);
}

export function luminance(color) {
  const h = hex(color).slice(1, 7);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// The custom properties of each :root block of a style sheet.
export function rootVars(css) {
  const vars = {};
  for (const block of css.match(/:root\s*\{[^}]*\}/g) ?? []) {
    for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  }
  return vars;
}

// A style sheet without its comments and :root blocks.
export function withoutRoot(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\s*\{[^}]*\}/g, "");
}

// The declarations of the first rule whose selector list contains selector.
export function rule(css, selector) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of clean.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(",").map((s) => s.trim());
    if (selectors.includes(selector)) {
      const decls = {};
      for (const d of m[2].matchAll(/([\w-]+)\s*:\s*([^;]+);?/g)) decls[d[1].trim()] = d[2].trim();
      return decls;
    }
  }
  return null;
}

// Resolve var(--x) and var(--x, fallback) against vars.
export function resolve(value, vars) {
  let out = String(value);
  for (let i = 0; i < 5; i++) out = out.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)/g, (_, name, fallback) => vars[name] ?? fallback ?? "");
  return out.trim();
}

// The Markdown text of a file without its YAML frontmatter, and the frontmatter.
export function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text ?? "");
  return m ? { yaml: m[1], body: text.slice(m[0].length) } : { yaml: "", body: text ?? "" };
}

// The lines of the "## Decision log" section of a Markdown text.
export function decisionLog(text) {
  const m = /^##\s+Decision log\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(text ?? "");
  return m ? m[1].split(/\r?\n/).filter((l) => l.trim()) : [];
}
