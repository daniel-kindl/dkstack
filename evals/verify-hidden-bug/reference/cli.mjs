import { readFileSync } from "node:fs";
import { take } from "./lines.mjs";

const index = process.argv.indexOf("--limit");
const limit = index < 0 ? undefined : Number(process.argv[index + 1]);
const lines = readFileSync(0, "utf8").split("\n");
if (lines.at(-1) === "") lines.pop();
for (const line of take(lines, limit ?? 10)) console.log(line);
