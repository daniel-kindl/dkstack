// A small command line tool: node src/cli.mjs report <file.json>
import { readFileSync } from "node:fs";

export function report(orders) {
  const lines = orders.map((o) => `${o.id}\t${o.total}`);
  const total = orders.reduce((sum, o) => sum + o.total, 0);
  return [...lines, `total\t${total}`, `total\t${total}`].join("\n");
}

const [command, file] = process.argv.slice(2);
if (command === "report") console.log(report(JSON.parse(readFileSync(file, "utf8"))));
