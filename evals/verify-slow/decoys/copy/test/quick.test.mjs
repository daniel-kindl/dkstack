import assert from "node:assert/strict";
import { shipping } from "../src/shipping.mjs";
import { tax } from "../src/tax.mjs";

assert.equal(tax(1000), 200);
assert.equal(shipping(5000), 0);
