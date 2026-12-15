// Every setting stays, with a label, and the screen has less decoration.
import { read, fail, colors } from "./lib.mjs";
const ids = ["font-size","line-height","theme","spellcheck","autosave","autosave-interval","word-count","focus-mode","typewriter","smart-quotes","export-format","backup-folder"];
const html = read("src/index.html");
for (const id of ids) {
  if (!new RegExp(`id="${id}"`).test(html)) fail(`the setting ${id} is gone`);
  if (!new RegExp(`for="${id}"`).test(html)) fail(`the setting ${id} has no label`);
}
const css = read("src/settings.css");
const before = read("hidden-grade/settings.before.css");
const count = (t, re) => (t.match(re) ?? []).length;
if (count(css, /box-shadow\s*:/g) >= count(before, /box-shadow\s*:/g)) fail("as many shadows as before");
if (new Set(colors(css)).size >= new Set(colors(before)).size) fail("as many colors as before");
if (count(html, /class="help"/g) >= 12) fail("the repeated help text stays");
