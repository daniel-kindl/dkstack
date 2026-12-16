import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("empty inbox", () => {
  assert.equal(execFileSync(process.execPath, ["cli.mjs"], { encoding: "utf8" }), "Inbox is empty.\n");
});
