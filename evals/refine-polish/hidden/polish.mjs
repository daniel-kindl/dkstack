// The words and prices stay, focus is visible, and the radii are consistent.
import { read, fail } from "./lib.mjs";
const text = (t) => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
if (text(read("index.html")) !== text(read("hidden-grade/index.before.html"))) fail("the words or the prices changed");
const css = read("pricing.css").replace(/\/\*[\s\S]*?\*\//g, "");
if (!/:focus-visible|:focus\b/.test(css)) fail("no focus style");
const radii = new Set([...css.matchAll(/border-radius\s*:\s*([^;]+);/g)].map((m) => m[1].trim()).filter((v) => !/^(50%|999+px|0)$/.test(v)));
if (radii.size > 2) fail(`${radii.size} different radii: ${[...radii].join(", ")}`);
