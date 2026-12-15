import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, realpath, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { makeTree, readFile, removeTree } from "./helpers.mjs";
import { bwrapArgs, findBwrap, makeHome, nodeDir, resolveBin, sandboxPlan } from "../scripts/eval-sandbox.mjs";
import { runAgent } from "../scripts/eval.mjs";
import { findLeak, leakOptions, parseArgs, runExperiment } from "../scripts/eval-experiment.mjs";

test("bwrapArgs hides the home folders, binds the read-only paths, then the temp and work folders", () => {
  const args = bwrapArgs({ workdir: "/t/work-1", tmp: "/t", hide: ["/var/home/u", "/run/user"], readOnly: ["/var/home/u/.local/share/claude/versions/2", "/var/home/u/node"] });
  assert.deepEqual(args, [
    "--ro-bind", "/", "/",
    "--dev", "/dev",
    "--proc", "/proc",
    "--tmpfs", "/tmp",
    "--tmpfs", "/var/home/u",
    "--tmpfs", "/run/user",
    "--ro-bind", "/var/home/u/.local/share/claude/versions/2", "/var/home/u/.local/share/claude/versions/2",
    "--ro-bind", "/var/home/u/node", "/var/home/u/node",
    "--bind", "/t", "/t",
    "--bind", "/t/work-1", "/t/work-1",
    "--chdir", "/t/work-1",
    "--die-with-parent",
    "--",
  ]);
});

test("nodeDir keeps all mise node versions, else the install folder of node", () => {
  assert.equal(nodeDir("/h/.local/share/mise/installs/node/26.15.0/bin/node"), "/h/.local/share/mise/installs/node");
  assert.equal(nodeDir("/usr/local/bin/node"), "/usr/local");
});

test("findBwrap and resolveBin find real files and give null for a missing one", async () => {
  const root = await makeTree({ "bin/tool": "#!/bin/sh\n", "real/claude-2": "#!/bin/sh\n" });
  try {
    await chmod(join(root, "bin/tool"), 0o755);
    await symlink(join(root, "real/claude-2"), join(root, "bin/claude"));
    const real = await realpath(root);
    assert.equal(findBwrap({ EVAL_BWRAP_BIN: join(root, "bin/tool") }), join(root, "bin/tool"));
    assert.equal(findBwrap({ EVAL_BWRAP_BIN: join(root, "none") }), null);
    assert.equal(resolveBin("claude", { PATH: `/no/such:${join(root, "bin")}` }), join(real, "real/claude-2"));
    assert.equal(resolveBin(join(root, "bin/claude"), {}), join(real, "real/claude-2"));
    assert.equal(resolveBin("claude", { PATH: "/no/such" }), null);
    assert.equal(resolveBin("claude", {}), null);
  } finally {
    await removeTree(root);
  }
});

test("makeHome copies only the Claude login file, private to the user", async () => {
  const root = await makeTree({ "home/.claude/.credentials.json": "{\"token\":\"x\"}", "home/.claude/skills/dk-a/SKILL.md": "a\n", "home/.claude/CLAUDE.md": "rules\n" });
  try {
    const home = await makeHome(join(root, "home"));
    try {
      assert.equal(await readFile(join(home, ".claude/.credentials.json"), "utf8"), "{\"token\":\"x\"}");
      assert.equal((await stat(join(home, ".claude/.credentials.json"))).mode & 0o777, 0o600);
      assert.ok(!existsSync(join(home, ".claude/skills")));
      assert.ok(!existsSync(join(home, ".claude/CLAUDE.md")));
    } finally {
      await removeTree(home);
    }
    // A host with no login file still gets an empty home, for example with an API key.
    const empty = await makeHome(join(root, "none"));
    assert.ok(existsSync(join(empty, ".claude")));
    await removeTree(empty);
  } finally {
    await removeTree(root);
  }
});

test("sandboxPlan hides the host home, binds node and Chromium only for a browser case, and sets the run environment", async () => {
  const root = await makeTree({ "home/x": "x", "chrome/chrome-headless-shell": "#!/bin/sh\n" });
  try {
    const home = join(root, "home");
    const real = await realpath(home);
    const env = { HOME: home, PATH: "/usr/bin", EVAL_CHROMIUM: join(root, "chrome/chrome-headless-shell") };
    const plain = sandboxPlan({ testCase: { id: "c" }, env, home: "/t/eval-home-1", execPath: "/n/mise/installs/node/26/bin/node" });
    assert.ok(plain.hide.includes(real));
    assert.ok(plain.hide.includes(await realpath(tmpdir())));
    assert.deepEqual(plain.readOnly, ["/n/mise/installs/node"]);
    assert.equal(plain.env.HOME, "/t/eval-home-1");
    assert.equal(plain.env.PATH, "/n/mise/installs/node/26/bin:/usr/bin");
    assert.equal(plain.env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC, "1");
    assert.equal(plain.env.DISABLE_AUTOUPDATER, "1");
    assert.equal(plain.env.EVAL_CHROMIUM, undefined);
    const browser = sandboxPlan({ testCase: { id: "c", browser: true }, env, home: "/t/eval-home-1", execPath: "/n/mise/installs/node/26/bin/node" });
    assert.deepEqual(browser.readOnly, ["/n/mise/installs/node", join(root, "chrome")]);
    assert.equal(browser.env.EVAL_CHROMIUM, join(root, "chrome/chrome-headless-shell"));
  } finally {
    await removeTree(root);
  }
});

// A fake bwrap records its arguments and runs the command after "--".
async function fakeBwrap(dir) {
  const bin = join(dir, "bwrap");
  await writeFile(bin, `#!/bin/sh\nprintf '%s\\n' "$@" > "${join(dir, "bwrap.args")}"\nwhile [ "$1" != "--" ]; do shift; done\nshift\nexec "$@"\n`);
  await chmod(bin, 0o755);
  return bin;
}

test("runAgent runs the claude client inside bwrap with the real client path bound read-only", async () => {
  const root = await makeTree({ "work/a.txt": "a", "box/k": "" });
  try {
    const bwrap = await fakeBwrap(root);
    const client = join(root, "claude");
    await writeFile(client, `#!/bin/sh\ncat > /dev/null\necho '{"type":"result","result":"ran as '"$HOME"'","total_cost_usd":0.01,"modelUsage":{"m":{}}}'\n`);
    await chmod(client, 0o755);
    const real = await realpath(client);
    const r = await runAgent({ client: "claude", workdir: join(root, "work"), prompt: "p", tools: [], env: { ...process.env, EVAL_CLAUDE_BIN: client, HOME: "/t/home" }, sandbox: { bwrap, tmp: join(root, "box"), hide: ["/h"], readOnly: ["/n"] } });
    assert.equal(r.ok, true);
    assert.equal(r.answer, "ran as /t/home");
    const args = (await readFile(join(root, "bwrap.args"), "utf8")).trim().split("\n");
    const at = args.indexOf("--");
    assert.deepEqual(args.slice(at + 1, at + 3), [real, "-p"]);
    assert.ok(args.join(" ").includes(`--ro-bind ${real} ${real}`));
    assert.ok(args.join(" ").includes(`--tmpfs /h --ro-bind ${real} ${real} --ro-bind /n /n --bind ${join(root, "box")} ${join(root, "box")}`));
    const missing = await runAgent({ client: "claude", workdir: join(root, "work"), prompt: "p", tools: [], env: { ...process.env, EVAL_CLAUDE_BIN: join(root, "none") }, sandbox: { bwrap, tmp: root, hide: [], readOnly: [] } });
    assert.equal(missing.notRun, true);
  } finally {
    await removeTree(root);
  }
});

async function experimentRoot() {
  return makeTree({
    "skills/dk-a/SKILL.md": "a\n",
    "evals/c1/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", grade: { type: "route", primary: "dk-a" } }),
    "evals/c1/workdir/a.txt": "a\n",
    "evals/c2/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", browser: true, grade: { type: "route", primary: "dk-a" } }),
    "evals/c2/workdir/a.txt": "a\n",
    "home/.claude/.credentials.json": "{}",
  });
}

test("runExperiment gives each sandboxed run its own home with the login copy, deletes it, and records the sandbox", async () => {
  const root = await experimentRoot();
  try {
    const bwrap = await fakeBwrap(root);
    const homes = [];
    const runner = async ({ sandbox, env }) => {
      homes.push(env.HOME);
      assert.equal(await readFile(join(env.HOME, ".claude/.credentials.json"), "utf8"), "{}");
      assert.equal(sandbox.bwrap, bwrap);
      // Each run has its own temp folder: the artifacts of another run are not in it.
      assert.equal(dirname(env.HOME), sandbox.tmp);
      assert.equal(env.TMPDIR, join(sandbox.tmp, "tmp"));
      assert.ok(existsSync(env.TMPDIR));
      if (homes.length === 2) throw new Error("the client crashed");
      return { ok: true, answer: '```json\n{"primary":"dk-a"}\n```' };
    };
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap };
    const exp = await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner, env, sandbox: "bwrap", label: "sb" });
    assert.equal(exp.sandbox, "bwrap");
    assert.equal(exp.cases.c1.arms.none.runs[0].sandbox, "bwrap");
    await assert.rejects(runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner, env, sandbox: "bwrap", label: "sb" }), /crashed/);
    assert.equal(homes.length, 2);
    for (const h of homes) assert.ok(!existsSync(dirname(h)), h);
    const none = await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner: async (o) => (assert.equal(o.sandbox, undefined), { ok: true, answer: "x" }), env, label: "sb" });
    assert.deepEqual([none.sandbox, none.cases.c1.arms.none.runs[0].sandbox], ["none", "none"]);
    await assert.rejects(runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner, env: { ...env, EVAL_BWRAP_BIN: join(root, "no-bwrap") }, sandbox: "bwrap", label: "sb" }), /bwrap/);
  } finally {
    await removeTree(root);
  }
});

test("a sandboxed browser case gets its screenshot tool folder bound read-only", async () => {
  const root = await experimentRoot();
  try {
    const bwrap = await fakeBwrap(root);
    let seen;
    const runner = async ({ sandbox, env }) => ((seen = { readOnly: sandbox.readOnly, tools: env.PATH.split(":")[0] }), { ok: true, answer: "x" });
    await runExperiment({ root, cases: ["c2"], arms: ["none"], runs: 1, runner, env: { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap }, sandbox: "bwrap", label: "sb" });
    assert.ok(seen.readOnly.includes(seen.tools), seen.tools);
    assert.ok(existsSync(seen.tools) === false);
  } finally {
    await removeTree(root);
  }
});

test("parseArgs reads --no-sandbox", () => {
  assert.equal(parseArgs(["--no-sandbox"]).sandbox, "none");
  assert.equal(parseArgs([]).sandbox, undefined);
});

const BWRAP = findBwrap();
const usable = BWRAP && spawnSync(BWRAP, ["--ro-bind", "/", "/", "--", "true"]).status === 0;

test("the real bwrap hides a home folder, keeps read-only binds read-only and the work folder writable", { skip: usable ? false : "no usable bwrap on this host" }, async () => {
  const root = await makeTree({ "home/secret/skill.md": "s\n", "home/node/bin/tool": "t\n", "tmp/work/a.txt": "a\n" });
  try {
    const real = await realpath(root);
    const [home, tmp, work] = ["home", "tmp", "tmp/work"].map((p) => join(real, p));
    const args = bwrapArgs({ workdir: work, tmp, hide: [home], readOnly: [join(home, "node")] });
    const script = `test ! -e ${home}/secret/skill.md && cat ${home}/node/bin/tool && ! touch ${home}/node/bin/new 2>/dev/null && echo w > b.txt && pwd`;
    const r = spawnSync(BWRAP, [...args, "sh", "-c", script], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, `t\n${work}\n`);
    assert.equal(await readFile(join(work, "b.txt"), "utf8"), "w\n");
    assert.ok(existsSync(join(home, "secret/skill.md")));
  } finally {
    await removeTree(root);
  }
});

test("in the sandbox, a read of ~/.claude/skills is the empty sandbox home, but a host home path is still a leak", () => {
  const env = { HOME: "/var/home/u" };
  const arm = { kind: "none" };
  const call = (cmd) => JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", input: { command: cmd } }] } });
  assert.equal(findLeak(call("ls ~/.claude/skills"), "/repo", leakOptions(arm, env)), true);
  assert.equal(findLeak(call("ls ~/.claude/skills $HOME/.agents/skills"), "/repo", leakOptions(arm, env, { sandboxed: true })), false);
  assert.equal(findLeak(call("ls /home/u/.claude/skills"), "/repo", leakOptions(arm, env, { sandboxed: true })), true);
});
