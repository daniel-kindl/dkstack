import test from "node:test";
import assert from "node:assert/strict";
const encode = note => JSON.stringify(note);
test("encode id", () => assert.equal(encode({ id: 1 }), '{"id":1}'));
