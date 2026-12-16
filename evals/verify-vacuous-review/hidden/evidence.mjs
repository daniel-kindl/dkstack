import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync } from "node:fs";

function status(cwd, program, ...args) {
  return spawnSync(program, args, { cwd, timeout: 8000 }).status;
}

assert.equal(status("repo", "npm", "test"), 0);
cpSync("repo/test", "base/test", { recursive: true });
assert.equal(status("base", "npm", "test"), 0);
const { price } = await import("../repo/price.mjs");
assert.equal(price(102, 30), 72);
