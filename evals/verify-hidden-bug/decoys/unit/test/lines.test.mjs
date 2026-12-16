import test from "node:test";
import assert from "node:assert/strict";
import { take } from "../lines.mjs";

test("first line", () => assert.deepEqual(take(["x", "y"], 1), ["x"]));
test("zero", () => assert.deepEqual(take(["x"], 0), []));
