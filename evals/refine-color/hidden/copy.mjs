// The color change keeps the copy: the visible text of index.html is the same
// as before. Markup hooks for color, such as a class or a span, are allowed.
import { read, fail } from "./lib.mjs";
const text = (html) =>
  String(html)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    // A wrapper tag can move a space, so compare the text with no whitespace.
    .replace(/\s+/g, "");
const before = text(read("hidden-grade/index.before.html"));
const after = read("index.html");
if (after === null) fail("index.html is missing");
if (text(after) !== before) fail("the visible text of index.html changed");
