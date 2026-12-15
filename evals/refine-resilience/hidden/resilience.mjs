// A card without a photo has no broken image, and long text can wrap.
import { read, fail, rule } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const C = await import(pathToFileURL(resolvePath("src/card.mjs")).href);
for (const photo of [null, undefined, ""]) {
  const html = C.renderCard({ name: "Maximiliane Oberhauser-Wittgenstein", email: "maximiliane.oberhauser-wittgenstein@verwaltung.example.org", photo });
  if (/null|undefined/.test(html)) fail(`the card prints ${photo}`);
  if (/<img\b[^>]*src="\s*"/.test(html)) fail("an image with no source");
  if (!/Maximiliane Oberhauser-Wittgenstein/.test(html)) fail("the name is missing");
}
const css = read("cards.css");
for (const sel of [".name", ".email"]) {
  const d = rule(css, sel) ?? {};
  const wraps = /anywhere|break-word/.test((d["overflow-wrap"] ?? "") + (d["word-wrap"] ?? "") + (d["word-break"] ?? ""));
  const clips = /ellipsis/.test(d["text-overflow"] ?? "") && /hidden/.test(d.overflow ?? "");
  if (/nowrap/.test(d["white-space"] ?? "") && !clips) fail(`${sel} cannot wrap and does not clip`);
  if (!wraps && !clips) fail(`${sel} has no rule for long text`);
}
