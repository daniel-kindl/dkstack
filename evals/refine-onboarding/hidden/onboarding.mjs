// The empty list explains what a project is and offers the first action.
import { fail } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
const R = await import(pathToFileURL(resolvePath("src/render.mjs")).href);
const empty = R.renderProjects([]);
const text = empty.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
if (text.split(" ").length < 8) fail("the empty state says too little");
if (!/<(button|a)\b[^>]*>[^<]*(create|new|start|add)[^<]*project/i.test(empty)) fail("no action to create the first project");
const one = R.renderProjects([{ id: 1, name: "Spring launch" }]);
if (!/Spring launch/.test(one) || /<(button|a)\b[^>]*>[^<]*(create|start)[^<]*first/i.test(one)) fail("the list with a project changed");
