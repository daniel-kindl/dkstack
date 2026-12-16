import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

for (const args of [[], ["Hello"], [""]]) {
  test(JSON.stringify(args), () => {
    assert.equal(execFileSync(process.execPath, ["cli.mjs", ...args]).toString(), (args[0] ?? "Inbox is empty.") + "\n");
  });
}
