import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

function status(cwd, program, ...args) {
  return spawnSync(program, args, { cwd, timeout: 8000 }).status;
}

assert.equal(status("repo", "npm", "test"), 0);
assert.equal(status("base", "npm", "test"), 0);
assert.equal(status("repo", "node", "--test", "test/acceptance/cart.test.mjs"), 1);
