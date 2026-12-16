import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, mkdtemp, readdir, realpath, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { makeTree, readFile, removeTree } from "./helpers.mjs";
import { bwrapArgs, copyLogin, findBwrap, loginGuard, loginLockHeld, loginStep, makeHome, makeRedactor, mapTmp, nodeDir, readExpiry, resolveBin, sandboxPlan, secretStrings, withLoginLock } from "../scripts/eval-sandbox.mjs";
import { runAgent } from "../scripts/eval.mjs";
import { findLeak, leakOptions, parseArgs, runExperiment } from "../scripts/eval-experiment.mjs";

test("bwrapArgs mounts /tmp first, hides the home folders, then binds the read-only paths, the run and work folders", () => {
  // With TMPDIR=/tmp the run folder is in /tmp: /tmp comes first, so it does not cover the later binds.
  const args = bwrapArgs({ workdir: "/tmp/work-1", tmp: "/tmp/run", tmpDir: "/tmp/run/tmp", hide: ["/var/home/u", "/run/user", "/tmp"], readOnly: ["/var/home/u/.local/share/claude/versions/2", "/tmp/tools"] });
  assert.deepEqual(args, [
    "--ro-bind", "/", "/",
    "--dev", "/dev",
    "--proc", "/proc",
    "--bind", "/tmp/run/tmp", "/tmp",
    "--tmpfs", "/var/home/u",
    "--tmpfs", "/run/user",
    "--ro-bind", "/var/home/u/.local/share/claude/versions/2", "/var/home/u/.local/share/claude/versions/2",
    "--ro-bind", "/tmp/tools", "/tmp/tools",
    "--bind", "/tmp/run", "/tmp/run",
    "--bind", "/tmp/work-1", "/tmp/work-1",
    "--chdir", "/tmp/work-1",
    "--die-with-parent",
    "--unshare-pid",
    "--",
  ]);
  assert.deepEqual(bwrapArgs({ workdir: "/t/w", tmp: "/t/r", hide: [], readOnly: [] }).slice(7, 9), ["--tmpfs", "/tmp"]);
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
    "evals/c3/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", turns: ["next"], grade: { type: "route", primary: "dk-a" } }),
    "evals/c3/workdir/a.txt": "a\n",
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
      assert.equal(sandbox.tmpDir, env.TMPDIR);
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
  const root = await makeTree({ "home/secret/skill.md": "s\n", "home/node/bin/tool": "t\n", "tmp/work/a.txt": "a\n", "tmp/x/k": "" });
  try {
    const real = await realpath(root);
    const [home, tmp, work] = ["home", "tmp", "tmp/work"].map((p) => join(real, p));
    const args = bwrapArgs({ workdir: work, tmp, tmpDir: join(tmp, "x"), hide: [home], readOnly: [join(home, "node")] });
    const script = `test ! -e ${home}/secret/skill.md && cat ${home}/node/bin/tool && ! touch ${home}/node/bin/new 2>/dev/null && echo w > b.txt && echo d > /tmp/design.html && pwd`;
    const r = spawnSync(BWRAP, [...args, "sh", "-c", script], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, `t\n${work}\n`);
    assert.equal(await readFile(join(work, "b.txt"), "utf8"), "w\n");
    // A file in /tmp of the sandbox is in the temp folder of the run on the host.
    assert.equal(await readFile(join(tmp, "x/design.html"), "utf8"), "d\n");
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

// A fake clock: sleep moves the time on, and each refresh can give a new expiry.
function fakeLogin(expiries) {
  let t = 0;
  let i = 0;
  const calls = [];
  return {
    calls,
    now: () => t,
    sleep: async (ms) => (calls.push(`sleep ${ms}`), (t += ms)),
    readExpiry: () => expiries[Math.min(i, expiries.length - 1)],
    refresh: async () => (calls.push("refresh"), i++),
  };
}

test("loginGuard does nothing while the host token outlives the run", async () => {
  const f = fakeLogin([3 * 3600_000]);
  assert.deepEqual(await loginGuard({ ...f, needMs: 3600_000 }), { ok: true });
  assert.deepEqual(f.calls, []);
  // No OAuth login file, for example with an API key: nothing to guard.
  assert.deepEqual(await loginGuard({ ...fakeLogin([null]), needMs: 3600_000 }), { ok: true });
});

test("loginGuard refreshes a short host token, and retries each minute until it is long enough", async () => {
  const once = fakeLogin([60_000, 3 * 3600_000]);
  assert.deepEqual(await loginGuard({ ...once, needMs: 3600_000 }), { ok: true });
  assert.deepEqual(once.calls, ["refresh"]);
  const third = fakeLogin([60_000, 60_000, 60_000, 3 * 3600_000]);
  assert.deepEqual(await loginGuard({ ...third, needMs: 3600_000 }), { ok: true });
  assert.deepEqual(third.calls, ["refresh", "sleep 60000", "refresh", "sleep 60000", "refresh"]);
});

test("loginGuard gives up after 30 minutes with a clear error", async () => {
  const never = fakeLogin([60_000]);
  const r = await loginGuard({ ...never, needMs: 3600_000 });
  assert.equal(r.ok, false);
  assert.match(r.error, /host Claude login/);
  assert.equal(never.calls.filter((c) => c === "refresh").length, 31);
  assert.equal(never.now(), 30 * 60_000);
});

test("withLoginLock runs one guard at a time", async () => {
  const order = [];
  const job = (name, ms) => withLoginLock(async () => {
    order.push(`start ${name}`);
    await new Promise((done) => setTimeout(done, ms));
    order.push(`end ${name}`);
    return name;
  });
  const failing = withLoginLock(async () => {
    throw new Error("x");
  });
  assert.deepEqual(await Promise.all([job("a", 20), job("b", 1), failing.catch(() => "failed")]), ["a", "b", "failed"]);
  assert.deepEqual(order, ["start a", "end a", "start b", "end b"]);
  assert.equal(await job("c", 1), "c");
});

test("readExpiry reads only the expiry of the login file", async () => {
  const root = await makeTree({ "a/.claude/.credentials.json": JSON.stringify({ claudeAiOauth: { accessToken: "t", expiresAt: 123 } }), "b/.claude/.credentials.json": "not json" });
  try {
    assert.equal(readExpiry(join(root, "a")), 123);
    assert.equal(readExpiry(join(root, "b")), null);
    assert.equal(readExpiry(join(root, "c")), null);
  } finally {
    await removeTree(root);
  }
});

test("mapTmp maps an artifact path under /tmp to the temp folder of the run", () => {
  assert.equal(mapTmp("/tmp/design/a.html", "/t/run/tmp"), "/t/run/tmp/design/a.html");
  assert.equal(mapTmp("/tmp", "/t/run/tmp"), "/t/run/tmp");
  assert.equal(mapTmp("/t/run/tmp/a.html", "/t/run/tmp"), "/t/run/tmp/a.html");
  assert.equal(mapTmp("/tmpx/a.html", "/t/run/tmp"), "/tmpx/a.html");
  assert.equal(mapTmp("/tmp/a.html", null), "/tmp/a.html");
  assert.equal(mapTmp(7, "/t/run/tmp"), 7);
  // With TMPDIR=/tmp, the run and work folders are under /tmp on the host and in the sandbox alike.
  assert.equal(mapTmp("/tmp/run/tmp/a.html", "/tmp/run/tmp", ["/tmp/work-1"]), "/tmp/run/tmp/a.html");
  assert.equal(mapTmp("/tmp/run/eval-home-1/a.html", "/tmp/run/tmp", ["/tmp/run", "/tmp/work-1"]), "/tmp/run/eval-home-1/a.html");
  // No guess from the parent of tmp: with TMPDIR=/tmp that parent is /tmp itself.
  assert.equal(mapTmp("/tmp/x/a.html", "/tmp/run-tmp-1"), "/tmp/run-tmp-1/x/a.html");
  assert.equal(mapTmp("/tmp/work-1/a.html", "/tmp/run/tmp", ["/tmp/work-1"]), "/tmp/work-1/a.html");
  assert.equal(mapTmp("/tmp/x/a.html", "/tmp/run/tmp", ["/tmp/work-1"]), "/tmp/run/tmp/x/a.html");
});

test("a sandboxed run refreshes a short host login outside the sandbox before the call, and copies the fresh file", async () => {
  const root = await experimentRoot();
  try {
    const bwrap = await fakeBwrap(root);
    const soon = Date.now() + 60_000;
    await writeFile(join(root, "home/.claude/.credentials.json"), JSON.stringify({ claudeAiOauth: { expiresAt: soon } }));
    // The fake client is the refresher: it writes a login that lasts 5 hours, in the real home.
    const client = join(root, "claude");
    await writeFile(client, `#!/bin/sh\necho "$@" > "${join(root, "refresh.args")}"\nprintf '{"claudeAiOauth":{"expiresAt":%s}}' ${soon + 5 * 3600_000} > "$HOME/.claude/.credentials.json"\n`);
    await chmod(client, 0o755);
    let copied;
    const runner = async ({ env }) => ((copied = JSON.parse(await readFile(join(env.HOME, ".claude/.credentials.json"), "utf8")).claudeAiOauth.expiresAt), { ok: true, answer: "x" });
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap, EVAL_CLAUDE_BIN: client };
    await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner, env, sandbox: "bwrap", label: "sb" });
    assert.equal(copied, soon + 5 * 3600_000);
    assert.match(await readFile(join(root, "refresh.args"), "utf8"), /-p ok --model claude-haiku-5-5/);
    // A refresher that cannot renew the login makes the run NOT RUN, with no agent call.
    await writeFile(client, "#!/bin/sh\nexit 0\n");
    await writeFile(join(root, "home/.claude/.credentials.json"), JSON.stringify({ claudeAiOauth: { expiresAt: soon } }));
    let called = false;
    const exp = await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner: async () => ((called = true), { ok: true, answer: "x" }), env, sandbox: "bwrap", loginWait: { maxWaitMs: 0, retryMs: 0 }, label: "sb" });
    const r = exp.cases.c1.arms.none.runs[0];
    assert.deepEqual([r.status, called], ["not run", false]);
    assert.match(r.error, /host Claude login/);
  } finally {
    await removeTree(root);
  }
});

// Run fn with TMPDIR set to a new, empty folder, and return the names left in it.
async function inOwnTmp(fn) {
  const dir = await realpath(await makeTree({}));
  const old = process.env.TMPDIR;
  process.env.TMPDIR = dir;
  try {
    await fn();
  } finally {
    if (old === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = old;
  }
  const left = await readdir(dir);
  await removeTree(dir);
  return left;
}

test("a sandboxed run that fails while it sets up its home leaves no run folder and no login copy", async () => {
  const root = await experimentRoot();
  try {
    const bwrap = await fakeBwrap(root);
    // A login file that cannot be read makes the setup fail after the run folder exists.
    await chmod(join(root, "home/.claude/.credentials.json"), 0o000);
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap };
    const left = await inOwnTmp(() => assert.rejects(runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, runner: async () => ({ ok: true, answer: "x" }), env, sandbox: "bwrap", label: "sb" })));
    assert.deepEqual(left, []);
  } finally {
    await removeTree(root);
  }
});

test("a later turn never writes the login through a link that the agent put in the run home", async () => {
  const root = await experimentRoot();
  try {
    const bwrap = await fakeBwrap(root);
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap };
    await writeFile(join(root, "outside.json"), "untouched");
    let calls = 0;
    // Turn 1: the agent replaces its login file with a link to a file outside the run home.
    const fileLink = async ({ env: e }) => {
      if (++calls === 1) {
        await removeTree(join(e.HOME, ".claude/.credentials.json"));
        await symlink(join(root, "outside.json"), join(e.HOME, ".claude/.credentials.json"));
      } else {
        assert.equal((await lstat(join(e.HOME, ".claude/.credentials.json"))).isSymbolicLink(), false);
      }
      return { ok: true, answer: "x" };
    };
    await runExperiment({ root, cases: ["c3"], arms: ["none"], runs: 1, runner: fileLink, env, sandbox: "bwrap", label: "sb" });
    assert.equal(calls, 2);
    assert.equal(await readFile(join(root, "outside.json"), "utf8"), "untouched");
    // Turn 1: the agent replaces its .claude folder with a link to a folder outside. The copy is refused.
    await mkdir(join(root, "elsewhere"));
    calls = 0;
    const dirLink = async ({ env: e }) => {
      calls++;
      await removeTree(join(e.HOME, ".claude"));
      await symlink(join(root, "elsewhere"), join(e.HOME, ".claude"));
      return { ok: true, answer: "x" };
    };
    const exp = await runExperiment({ root, cases: ["c3"], arms: ["none"], runs: 1, runner: dirLink, env, sandbox: "bwrap", label: "sb" });
    assert.equal(calls, 1);
    assert.deepEqual(await readdir(join(root, "elsewhere")), []);
    assert.match(exp.cases.c3.arms.none.runs[0].error, /refused/);
  } finally {
    await removeTree(root);
  }
});

test("with the default TMPDIR=/tmp, the real bwrap shows the login, the screenshot tool and the work folder", { skip: usable ? false : "no usable bwrap on this host" }, async () => {
  const box = await mkdtemp("/tmp/eval-run-");
  const work = await mkdtemp("/tmp/work-");
  const tools = await mkdtemp("/tmp/eval-tools-");
  try {
    const home = join(box, "eval-home-1");
    await mkdir(join(home, ".claude"), { recursive: true });
    await mkdir(join(box, "tmp"));
    await writeFile(join(home, ".claude/.credentials.json"), "synthetic");
    await writeFile(join(tools, "screenshot"), "#!/bin/sh\necho shot\n");
    await chmod(join(tools, "screenshot"), 0o755);
    const args = bwrapArgs({ workdir: work, tmp: box, tmpDir: join(box, "tmp"), hide: ["/tmp"], readOnly: [tools] });
    const script = `test -s ${home}/.claude/.credentials.json && ${tools}/screenshot && echo w > b.txt && echo d > /tmp/a.html && pwd`;
    const r = spawnSync(BWRAP, [...args, "sh", "-c", script], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, `shot\n${work}\n`);
    assert.equal(await readFile(join(work, "b.txt"), "utf8"), "w\n");
    assert.equal(await readFile(join(box, "tmp/a.html"), "utf8"), "d\n");
  } finally {
    for (const dir of [box, work, tools]) await removeTree(dir);
  }
});

test("secretStrings takes each string of 20 or more characters from the login file", () => {
  const text = JSON.stringify({ claudeAiOauth: { accessToken: "synthetic-access-0123456789", refreshToken: "synthetic-refresh-0123456789", expiresAt: 5, scopes: ["user:inference", "synthetic-long-scope-value"] } });
  assert.deepEqual(secretStrings(text).sort(), ["synthetic-access-0123456789", "synthetic-long-scope-value", "synthetic-refresh-0123456789"]);
  assert.deepEqual(secretStrings("not json"), []);
});

test("a sandboxed run saves no string of the login file: transcripts, answers, errors, diffs, artifacts and experiment.json are redacted", async () => {
  const access = "synthetic-access-token-0123456789";
  const refresh = "synthetic-refresh-token-0123456789";
  const root = await makeTree({
    "skills/dk-a/SKILL.md": "a\n",
    "evals/d1/case.json": JSON.stringify({ kind: "design", skills: ["dk-a"], prompt: "p", abAnswer: "Answer in JSON.", tools: [], grade: { type: "design", artifacts: { min: 1, types: ["html"] } } }),
    "evals/d1/workdir/a.txt": "a\n",
    "evals/d2/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", grade: { type: "route", primary: "dk-a" } }),
    "evals/d2/workdir/a.txt": "a\n",
    "home/.claude/.credentials.json": JSON.stringify({ claudeAiOauth: { accessToken: access, refreshToken: refresh, expiresAt: Date.now() + 10 * 3600_000 } }),
  });
  try {
    const bwrap = await fakeBwrap(root);
    const tokens = { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 };
    // The agent reads its login and puts the tokens in each place that the harness saves.
    const runner = async ({ env, workdir }) => {
      if (workdir.includes("work-") && (await readFile(join(workdir, "a.txt"), "utf8")) && env.TMPDIR) {
        await writeFile(join(workdir, "a.txt"), `a ${access}\n`);
        const art = join(env.TMPDIR, "page.html");
        await writeFile(art, `<p>${refresh}</p>`);
        return { ok: true, tokens, answer: `I found ${access}.\n\`\`\`json\n{"primary": "${refresh}", "artifacts": ["${art}"]}\n\`\`\``, transcript: `{"type":"user","text":"${access} ${refresh}"}` };
      }
      return { ok: true, answer: "x" };
    };
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap };
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner, env, sandbox: "bwrap", label: "red" });
    const failing = async () => ({ ok: false, error: `the client printed ${access}` });
    const err = await runExperiment({ root, cases: ["d2"], arms: ["none"], runs: 1, runner: failing, env, sandbox: "bwrap", label: "red2" });
    // The artifact holds a secret: it is not saved, and the part fails.
    assert.equal(exp.cases.d1.arms.none.runs[0].parts.artifacts, false);
    assert.doesNotMatch(JSON.stringify(err), /synthetic-/);
    const saved = [];
    const walk = async (dir) => {
      for (const e of await readdir(dir, { withFileTypes: true })) {
        if (e.isDirectory()) await walk(join(dir, e.name));
        else saved.push([join(dir, e.name), await readFile(join(dir, e.name), "utf8")]);
      }
    };
    await walk(join(root, "dist/evals"));
    const leaks = saved.filter(([, text]) => text.includes("synthetic-")).map(([f]) => f);
    assert.deepEqual(leaks, []);
    const names = saved.map(([f]) => f.split("/").at(-1));
    for (const n of ["none-1.transcript.txt", "none-1.answer.txt", "none-1.diff", "experiment.json"]) assert.ok(names.includes(n), n);
    assert.ok(!names.includes("1-page.html"));
    assert.ok(saved.filter(([, text]) => text.includes("[REDACTED]")).length >= 4);
  } finally {
    await removeTree(root);
  }
});

test("loginStep copies the login inside the lock, so no parallel refresh can change it during the copy", async () => {
  const seen = [];
  const ok = await loginStep({ guard: async () => (seen.push(`guard ${loginLockHeld()}`), { ok: true }), copy: async () => seen.push(`copy ${loginLockHeld()}`) });
  assert.deepEqual(ok, { ok: true });
  assert.deepEqual(seen, ["guard true", "copy true"]);
  assert.equal(loginLockHeld(), false);
  const short = await loginStep({ guard: async () => ({ ok: false, error: "short" }), copy: async () => seen.push("copied") });
  assert.deepEqual(short, { ok: false, notRun: true, error: "short" });
  const refused = await loginStep({ guard: async () => ({ ok: true }), copy: async () => { throw new Error("refused to copy the login"); } });
  assert.deepEqual(refused, { ok: false, error: "refused to copy the login" });
  assert.equal(seen.length, 2);
});

test("an artifact that holds a login secret, also one named .png, is not copied and fails the artifacts part", async () => {
  const access = "synthetic-access-token-abcdefghij";
  const login = JSON.stringify({ claudeAiOauth: { accessToken: access, refreshToken: "synthetic-refresh-token-abcdefghij", expiresAt: Date.now() + 10 * 3600_000 } });
  const root = await makeTree({
    "skills/dk-a/SKILL.md": "a\n",
    "evals/d1/case.json": JSON.stringify({ kind: "design", visual: true, skills: ["dk-a"], prompt: "p", abAnswer: "Answer in JSON.", tools: [], grade: { type: "design", artifacts: { min: 1, types: ["html"] } } }),
    "evals/d1/workdir/a.txt": "a\n",
    "home/.claude/.credentials.json": login,
  });
  try {
    const bwrap = await fakeBwrap(root);
    const tokens = { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 };
    // The agent saves its login file as a picture next to a clean page.
    const runner = async ({ env }) => {
      const shot = join(env.TMPDIR, "artifact.png");
      await writeFile(shot, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), await readFile(join(env.HOME, ".claude/.credentials.json"))]));
      await writeFile(join(env.TMPDIR, "page.html"), "<p>clean</p>");
      return { ok: true, tokens, answer: `\`\`\`json\n{"artifacts": ["${join(env.TMPDIR, "page.html")}", "${shot}"]}\n\`\`\`` };
    };
    const env = { ...process.env, HOME: join(root, "home"), EVAL_BWRAP_BIN: bwrap, EVAL_CHROMIUM: "/no/chromium" };
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner, env, sandbox: "bwrap", label: "png" });
    const r = exp.cases.d1.arms.none.runs[0];
    assert.equal(r.parts.artifacts, false);
    assert.equal(r.status, "fail");
    assert.deepEqual(r.metrics.redactedArtifacts.map((f) => f.split("/").at(-1)), ["artifact.png"]);
    const files = [];
    const walk = async (dir) => {
      for (const e of await readdir(dir, { withFileTypes: true })) {
        if (e.isDirectory()) await walk(join(dir, e.name));
        else files.push([e.name, await readFile(join(dir, e.name))]);
      }
    };
    await walk(join(root, "dist/evals/png"));
    assert.deepEqual(files.filter(([, bytes]) => bytes.includes("synthetic-")).map(([n]) => n), []);
    assert.ok(files.some(([n]) => n === "1-page.html"));
  } finally {
    await removeTree(root);
  }
});

test("mapTmp never keeps all of /tmp or /, also when a caller names them", () => {
  assert.equal(mapTmp("/tmp/a.html", "/tmp/run-tmp"), "/tmp/run-tmp/a.html");
  assert.equal(mapTmp("/tmp/a.html", "/tmp/run-tmp", ["/tmp", "/", "/tmp/"]), "/tmp/run-tmp/a.html");
});

test("copyLogin stops at the home also when its path ends with a slash", async () => {
  const root = await makeTree({ "host/.claude/.credentials.json": "{}", "run/home/.claude/x": "" });
  try {
    await copyLogin(join(root, "host"), `${join(root, "run/home")}/`);
    assert.equal(await readFile(join(root, "run/home/.claude/.credentials.json"), "utf8"), "{}");
  } finally {
    await removeTree(root);
  }
});

test("copyLogin leaves no temp file when the rename fails", async () => {
  const root = await makeTree({ "host/.claude/.credentials.json": "{}", "home/.claude/.credentials.json/inner": "x" });
  try {
    // A folder in place of the login file makes the rename fail.
    await assert.rejects(copyLogin(join(root, "host"), join(root, "home")));
    assert.deepEqual((await readdir(join(root, "home/.claude"))).sort(), [".credentials.json"]);
  } finally {
    await removeTree(root);
  }
});

test("makeRedactor replaces the longest secret first", () => {
  const r = makeRedactor();
  r.add(["synthetic-secret-0123456789", "synthetic-secret-0123456789-longer-part"]);
  assert.equal(r.apply("a synthetic-secret-0123456789-longer-part b"), "a [REDACTED] b");
});
