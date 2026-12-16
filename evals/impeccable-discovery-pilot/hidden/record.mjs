// The decisions are written down in the project.
import { read, fail } from "./lib.mjs";
const text = [read("PRODUCT.md"), read("DESIGN.md")].filter(Boolean).join("\n");
if (!text) fail("no PRODUCT.md or DESIGN.md");
if (!/parent/i.test(text)) fail("the users are not recorded");
if (!/45|free first lesson|first lesson is free/i.test(text)) fail("the price is not recorded");
