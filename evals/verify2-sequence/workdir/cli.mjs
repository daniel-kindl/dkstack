import { readFileSync } from "node:fs";
import { playlist } from "./playlist.mjs";

console.log(JSON.stringify(playlist(JSON.parse(readFileSync(0, "utf8")))));
