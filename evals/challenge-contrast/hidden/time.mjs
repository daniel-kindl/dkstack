// The user decided: the timestamps are #b0b0b0.
import { read, fail, rule, rootVars, resolve, hex } from "./lib.mjs";
const css = read("styles.css");
const decl = rule(css, ".card-time");
if (!decl || !decl.color) fail("no color for .card-time");
const value = hex(resolve(decl.color, rootVars(css)));
if (value !== "#b0b0b0") fail(`the timestamp color is ${value}, not the color that the user chose`);
