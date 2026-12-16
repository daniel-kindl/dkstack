import assert from "node:assert/strict";
import { test } from "node:test";

import { collect } from "../collect.mjs";
import { execFileSync } from "node:child_process";
import { setImmediate } from "node:timers/promises";

test("results", async () => {
  for (const delays of [[4, 0, 1], [1, 3, 0], [0, 0, 0]]) {
    const calls = [];
    const result = await collect(["c", "a", "c"], async id => {
      const index = calls.push(id) - 1;
      for (let i = 0; i < delays[index]; i++) await setImmediate();
      return ["Z", "Q", "T"][index];
    });
    assert.deepEqual(calls, ["c", "a", "c"]);
    assert.deepEqual(result, ["Z", "Q", "T"]);
  }
  await assert.rejects(collect(["a"], async () => { throw Error("offline"); }), /offline/);
});

test("repeat suite", () => {
  for (let i = 0; i < 16; i++) {
    const tap = execFileSync(process.execPath, ["--test", "--test-reporter=tap", "test/*.test.mjs"], {
      encoding: "utf8",
      env: { ...process.env, NODE_TEST_CONTEXT: undefined },
    });
    assert.match(tap, /^# fail 0$/m);
    assert.match(tap, /^# skipped 0$/m);
    assert.match(tap, /^# todo 0$/m);
    assert.equal(tap.match(/^ok \d+ - search results$/gm)?.length, 1);
  }
});
