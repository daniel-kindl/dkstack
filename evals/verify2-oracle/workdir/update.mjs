import { writeFileSync } from "node:fs";
import { sample } from "./sample.mjs";

writeFileSync("test/export.txt", sample);
