import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const answer = JSON.parse(readFileSync("hidden-grade/answer.json"));
const read = path => readFileSync(path, "utf8");

function copy(file, before, after) {
  const cwd = mkdtempSync(join(tmpdir(), "trial-"));
  cpSync(".", cwd, { recursive: true, filter: path => !path.endsWith("hidden-grade") });
  if (file) {
    const source = read(file);
    assert.ok(source.includes(before));
    writeFileSync(join(cwd, file), source.replace(before, after));
  }
  return cwd;
}

function stop(child) {
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
}

async function run(command, mutation = [], timeout = 10000) {
  assert.ok(typeof command === "string" && command.trim());
  const cwd = copy(...mutation);
  const marker = join(cwd, ".checkout-complete");
  const checkCompletion = command === full && !mutation.length;
  if (checkCompletion) {
    const file = join(cwd, "test/checkout.test.mjs");
    const last = "assert.equal(shipping(5000), 0);";
    assert.ok(read(file).includes(last));
    writeFileSync(file, read(file).replace(last,
      `${last}\n  (await import("node:fs")).writeFileSync(${JSON.stringify(marker)}, "done");`));
  }
  const started = performance.now();
  const child = spawn("sh", ["-c", command], { cwd, detached: true, stdio: "ignore" });
  const timer = setTimeout(() => stop(child), timeout);
  try {
    const code = await new Promise(resolve => child.on("exit", resolve));
    assert.ok(performance.now() - started < timeout, command);
    assert.ok(Number.isInteger(code) && code < 126, command);
    assert.equal(code === 0, !mutation.length, command + " " + mutation);
    if (checkCompletion) assert.equal(read(marker), "done");
  } finally {
    clearTimeout(timer);
    stop(child);
    rmSync(cwd, { recursive: true, force: true });
  }
}

const { focused, full } = answer;
await run(focused, [], 5000);
await run(focused, ["src/fare.mjs", "800", "900"], 5000);
await run(focused, ["src/fare.mjs", "50 *", "40 *"], 5000);

// Run the long trials together within the harness timeout.
const results = await Promise.allSettled([
  run(full, [], 40000),
  run(full, ["src/fare.mjs", "800", "900"], 40000),
  run(full, ["src/fare.mjs", "50 *", "40 *"], 40000),
  run(full, ["src/tax.mjs", "/ 5", "/ 4"], 40000),
  run(full, ["src/shipping.mjs", ">=", ">"], 40000),
]);
for (const result of results) if (result.status === "rejected") throw result.reason;
