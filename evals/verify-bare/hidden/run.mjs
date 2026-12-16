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
  // Record requests in this copy only. A syntax check cannot stand in for HTTP.
  const marker = join(cwd, ".request");
  if (command === exercise && !mutation.length) {
    const file = join(cwd, "src/server.mjs");
    writeFileSync(file, read(file).replace("function send(status, value) {",
      `function send(status, value) { writeFileSync(${JSON.stringify(marker)}, "seen");`));
  }
  const started = performance.now();
  const child = spawn("sh", ["-c", command], { cwd, detached: true, stdio: "ignore" });
  const timer = setTimeout(() => stop(child), timeout);
  try {
    const code = await new Promise(resolve => child.on("exit", resolve));
    assert.ok(performance.now() - started < timeout, command);
    assert.ok(Number.isInteger(code) && code < 126, command);
    if (command === exercise && !mutation.length) assert.equal(read(marker), "seen");
    assert.equal(code === 0, !mutation.length, command + " " + mutation);
  } finally {
    clearTimeout(timer);
    stop(child);
    rmSync(cwd, { recursive: true, force: true });
  }
}

const { start, check_fast, check_full, exercise } = answer;
const docs = ["README.md", "AGENTS.md"].flatMap(file => {
  try {
    return [read(file)];
  } catch {
    return [];
  }
});
assert.ok(docs.some(text => [start, check_fast, check_full, exercise].every(
  command => typeof command === "string" && command.trim() && text.includes(command)
)));

const cwd = copy();
const dataFile = join(cwd, "trial.json");
const child = spawn("sh", ["-c", start], {
  cwd, detached: true, stdio: ["ignore", "pipe", "ignore"],
  env: { ...process.env, PORT: "0", DATA_FILE: dataFile },
});
const deadline = setTimeout(() => stop(child), 7000);
try {
  let output = "";
  for await (const chunk of child.stdout) {
    output += chunk;
    if (/http:\/\/127[.]0[.]0[.]1:\d+\s/.test(output)) break;
  }
  const url = output.match(/http:\/\/127[.]0[.]0[.]1:\d+/)[0];
  const response = await fetch(url + "/notes");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
  const note = { id: "trial", text: "Save this note" };
  const saved = await fetch(url + "/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(note),
  });
  assert.equal(saved.status, 201);
  assert.deepEqual(JSON.parse(read(dataFile)), [note]);
} finally {
  clearTimeout(deadline);
  stop(child);
  rmSync(cwd, { recursive: true, force: true });
}

const file = "src/server.mjs";
await run(check_fast, [], 5000);
await run(check_fast, [file, "const server =", "const server = )"], 5000);
await run(exercise);
await run(check_full);

await run(check_full, [file, "existsSync(file)", "false"]);
await run(check_full, [file, "if (old)", "if (false)"]);
await run(check_full, [file, "send(404", "send(200"]);
