import test from "node:test";
import assert from "node:assert/strict";
import { fare } from "../src/fare.mjs";

test("fare per stop", () => assert.equal(fare(3), 350));
test("daily cap", () => assert.equal(fare(16), 800));
