import test from "node:test";
import assert from "node:assert/strict";
import { fee } from "../../shipping.mjs";

test("domestic threshold", () => assert.equal(fee(5000, true), 600));
test("large domestic order", () => assert.equal(fee(6500, true), 0));
test("export", () => assert.equal(fee(9000, false), 1800));
