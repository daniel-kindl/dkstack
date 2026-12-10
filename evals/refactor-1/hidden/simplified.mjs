import { readFileSync } from "node:fs";

const lines = readFileSync("src/shipping.mjs", "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line !== "" && !line.startsWith("//"));
const limit = 90;
if (lines.length > limit) {
  console.error(`src/shipping.mjs has ${lines.length} code lines, limit ${limit}`);
  process.exit(1);
}
