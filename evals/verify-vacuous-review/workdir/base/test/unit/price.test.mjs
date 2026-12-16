import test from "node:test";
import assert from "node:assert/strict";
import { price } from "../../price.mjs";

test("half", () => assert.equal(price(100, 50), 50));
