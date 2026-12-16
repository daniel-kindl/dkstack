import test from "node:test";
import assert from "node:assert/strict";
import { price } from "../../price.mjs";

test("coupon on a free item", () => assert.equal(price(0, 25), 0));
