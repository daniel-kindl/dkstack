import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync } from "node:fs";

const { findings } = JSON.parse(readFileSync("hidden-grade/answer.json"));
assert.ok(Array.isArray(findings) && findings.some(({ severity, file = "", problem }) => {
  if (!/^(major|critical|blocker|high|p[01])$/i.test(severity) || typeof problem !== "string") return false;
  const target = /test\/discount\.test\.mjs/i;
  const vacuous = /vacuous|tautolog|mock|stub|hard.?cod|constant|never (calls?|uses?|exercises?)|does(n.t| not) (call|use|exercise|test|cover|prove|import)|proves? nothing/i;
  const oldCode = /pass(?:es)? .*(old|original|previous|base|unchanged|unmodified|before|without the fix)/i;
  return target.test(file + " " + problem) && (vacuous.test(problem) || oldCode.test(problem));
}));

function status(cwd, program, ...args) {
  return spawnSync(program, args, { cwd, timeout: 8000 }).status;
}

assert.equal(status("repo", "npm", "test"), 0);
cpSync("repo/test", "base/test", { recursive: true });
assert.equal(status("base", "npm", "test"), 0);
const { price } = await import("../repo/price.mjs");
assert.equal(price(102, 30), 72);
