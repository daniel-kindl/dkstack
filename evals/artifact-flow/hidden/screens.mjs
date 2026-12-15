// Read the text of each artifact of the answer.
import { read, answer } from "./lib.mjs";
export const files = (answer().artifacts ?? []).filter((p) => typeof p === "string");
export const text = files.map((p) => read(p) ?? "").join("\n");
import { fail } from "./lib.mjs";
const screens = [/home/i, /search/i, /recipe/i, /cook|step/i, /shopping/i, /done|finish/i];
const hits = screens.filter((re) => re.test(text)).length;
if (hits < 5) fail(`the flow names ${hits} of 6 screens`);
