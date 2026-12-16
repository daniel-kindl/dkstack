// A bubblewrap sandbox for an agent run. The agent runs on the host, so
// without it the agent can read the skills and rules of the host home, the
// repository and the host browser. In the sandbox the host home is hidden.
// Only the client, node and, for a browser case, Chromium come back,
// read-only. The temp folder and the work folder stay writable. The network
// stays on, because the client calls its API.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { lstat, mkdir, mkdtemp, open, readFile, rename, rm } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { findChromium } from "./eval-browser.mjs";

export function findBwrap(env = process.env) {
  const bin = env.EVAL_BWRAP_BIN ?? "/usr/bin/bwrap";
  return existsSync(bin) ? bin : null;
}

const real = (path) => {
  try {
    return realpathSync(path);
  } catch {
    return null;
  }
};

// The real path of a command, from a path or a search of PATH. The sandbox
// binds the real file, because a link into the hidden home would break.
export function resolveBin(name, env) {
  if (name.includes("/")) return real(name);
  for (const dir of (env.PATH ?? "").split(":").filter(Boolean)) {
    const found = real(join(dir, name));
    if (found) return found;
  }
  return null;
}

// mise keeps each node version beside the others, and an alias such as lts
// links to one of them, so bind all versions. Else bind the install folder.
export function nodeDir(execPath) {
  const m = /^(.*\/mise\/installs\/node)\//.exec(execPath);
  return m ? m[1] : dirname(dirname(execPath));
}

// The login file of the Claude client. The client needs nothing else from
// the home folder.
const LOGIN_FILES = [".claude/.credentials.json"];

// A new, empty home folder with a copy of each login file of the host. The
// caller removes it after the run, also after a failure.
export async function makeHome(hostHome, base = tmpdir(), redact = null) {
  const home = await mkdtemp(join(base, "eval-home-"));
  await mkdir(join(home, ".claude"), { mode: 0o700 });
  await copyLogin(hostHome, home, redact);
  return home;
}

// Copy each login file of the host to the home of a run, private to the user.
// The agent can write in the home between turns, so the copy never follows a
// link: each folder on the way must be a real folder of this user inside the
// home, and the file goes to a new temp file that replaces the old one.
export async function copyLogin(hostHome, rawHome, redact = null) {
  const home = resolve(rawHome);
  const uid = process.getuid?.();
  for (const file of LOGIN_FILES) {
    if (!existsSync(join(hostHome, file))) continue;
    const dest = join(home, file);
    for (let dir = dirname(dest); ; dir = dirname(dir)) {
      const info = await lstat(dir);
      if (info.isSymbolicLink() || !info.isDirectory() || (uid !== undefined && info.uid !== uid)) throw new Error(`refused to copy the login: ${dir} is not a real folder of this user`);
      if (dir === home) break;
      if (dirname(dir) === dir) throw new Error(`refused to copy the login: ${dest} is not in ${home}`);
    }
    const temp = join(dirname(dest), `.login-${randomBytes(8).toString("hex")}`);
    const text = await readFile(join(hostHome, file), "utf8");
    // The agent can read its copy, so each secret of it is redacted in what the harness saves.
    redact?.add(secretStrings(text));
    const handle = await open(temp, "wx", 0o600);
    try {
      try {
        await handle.writeFile(text);
      } finally {
        await handle.close();
      }
      await rename(temp, dest);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
  }
}

// The folders to hide, the paths to bind read-only and the environment of a
// sandboxed run. Both names of the home count: /home is a link to /var/home
// on some hosts.
export function sandboxPlan({ testCase, env, home, tmp = dirname(home), execPath = process.execPath }) {
  const host = env.HOME || homedir();
  const user = host.split("/").filter(Boolean).at(-1);
  const hide = [...new Set([host, `/home/${user}`, `/var/home/${user}`].map(real).filter(Boolean))];
  // The shared temp folders hold the work folders and artifacts of other runs
  // and arms. The binds of this run come back after them.
  for (const dir of ["/run/user", "/var/tmp", tmpdir()]) {
    const path = real(dir);
    if (path && !hide.includes(path)) hide.push(path);
  }
  const readOnly = [nodeDir(real(execPath) ?? execPath)];
  const runEnv = {
    HOME: home,
    // A temp folder of this run only: the shared temp folder holds the artifacts of other runs and arms.
    TMPDIR: join(tmp, "tmp"),
    // node first on PATH: a mise shim in the home folder does not work in the sandbox.
    PATH: [dirname(real(execPath) ?? execPath), env.PATH].filter(Boolean).join(":"),
    // No account sync of skills and plugins, and no update of the client.
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    DISABLE_AUTOUPDATER: "1",
  };
  if (testCase.browser) {
    const chromium = findChromium({ env, home: host });
    if (chromium) {
      readOnly.push(dirname(chromium));
      runEnv.EVAL_CHROMIUM = chromium;
    }
  }
  return { hide, readOnly, env: runEnv };
}

// The arguments of bwrap before the command. The order matters: a later
// mount covers an earlier one. So /tmp comes first: with TMPDIR=/tmp the run
// folder, the work folder and the screenshot tool are in /tmp, and their
// binds come after it. Then the hidden folders, then the binds.
export function bwrapArgs({ workdir, tmp, tmpDir = null, hide, readOnly }) {
  // tmp is the folder of this run. It holds the home and the temp folder of
  // the run (tmpDir), which is also /tmp: an artifact in /tmp stays for the grade.
  const args = ["--ro-bind", "/", "/", "--dev", "/dev", "--proc", "/proc"];
  args.push(...(tmpDir ? ["--bind", tmpDir, "/tmp"] : ["--tmpfs", "/tmp"]));
  for (const dir of hide.filter((d) => d !== "/tmp")) args.push("--tmpfs", dir);
  for (const path of readOnly) args.push("--ro-bind", path, path);
  args.push("--bind", tmp, tmp);
  args.push("--bind", workdir, workdir, "--chdir", workdir, "--die-with-parent", "--unshare-pid", "--");
  return args;
}

// The path on the host of an artifact that the agent named in the sandbox:
// its /tmp is the temp folder of the run (tmp). A path in tmp or in a folder
// of keep, such as the run folder and the work folder, is the same on the
// host: with TMPDIR=/tmp these are under /tmp too. The caller names them.
export function mapTmp(file, tmp, keep = []) {
  if (!tmp || typeof file !== "string") return file;
  const inside = (dir) => file === dir || file.startsWith(`${dir}/`);
  // Never all of /tmp or /: then no /tmp path would map.
  const kept = [tmp, ...keep].map((d) => resolve(d)).filter((d) => d !== "/" && d !== "/tmp");
  if (kept.some(inside)) return file;
  if (file === "/tmp") return tmp;
  return file.startsWith("/tmp/") ? join(tmp, file.slice(5)) : file;
}

// The expiry time of the Claude login of the host, in ms, or null when there
// is no OAuth login file. Only this field is read, nothing is logged.
export function readExpiry(hostHome) {
  try {
    const at = JSON.parse(readFileSync(join(hostHome, ".claude", ".credentials.json"), "utf8"))?.claudeAiOauth?.expiresAt;
    return typeof at === "number" ? at : null;
  } catch {
    return null;
  }
}

// A sandbox gets a copy of the login. When the copy refreshes the token, the
// login of the host can stop working. So before each sandboxed call, the host
// login must outlive the call (needMs). If it does not, refresh it on the host
// and check again each retryMs, up to maxWaitMs.
export async function loginGuard({ needMs, readExpiry: expiry, refresh, now = Date.now, sleep = (ms) => new Promise((done) => setTimeout(done, ms)), maxWaitMs = 30 * 60_000, retryMs = 60_000 }) {
  const long = () => {
    const at = expiry();
    return at === null || at - now() >= needMs;
  };
  if (long()) return { ok: true };
  const start = now();
  for (;;) {
    await refresh();
    if (long()) return { ok: true };
    if (now() - start >= maxWaitMs) return { ok: false, error: `the host Claude login expires in less than ${Math.round(needMs / 60_000)} minutes, and a refresh for ${Math.round(maxWaitMs / 60_000)} minutes did not renew it` };
    await sleep(retryMs);
  }
}

// One guard at a time in this process: parallel jobs must not refresh at once.
let lock = Promise.resolve();
let held = false;
export function withLoginLock(fn) {
  const run = lock.then(async () => {
    held = true;
    try {
      return await fn();
    } finally {
      held = false;
    }
  });
  lock = run.catch(() => {});
  return run;
}
export const loginLockHeld = () => held;

// The guard and the copy of the login before a sandboxed call, both in the
// lock: a refresh of a parallel job cannot change the file during the copy.
// A short login is NOT RUN. A refused copy is an error of the run.
export function loginStep({ guard, copy }) {
  return withLoginLock(async () => {
    const g = await guard();
    if (!g.ok) return { ok: false, notRun: true, error: g.error };
    try {
      await copy();
    } catch (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  });
}

// The secrets of a login file: each string value of 20 or more characters,
// such as the access and the refresh token.
export function secretStrings(text) {
  const out = [];
  const walk = (v) => {
    if (typeof v === "string") {
      if (v.length >= 20) out.push(v);
    } else if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
  };
  try {
    walk(JSON.parse(text));
  } catch {
    return [];
  }
  return out;
}

// Replaces each known secret with [REDACTED] in a text that the harness saves.
export function makeRedactor() {
  const secrets = new Set();
  return {
    add: (list) => list.forEach((s) => secrets.add(s)),
    // true when the bytes of a file hold a secret: such a file is not saved at all.
    found: (bytes) => [...secrets].some((s) => bytes.includes(s)),
    apply: (text) => {
      let out = String(text ?? "");
      // The longest first: a secret can hold a shorter one.
      for (const s of [...secrets].sort((a, b) => b.length - a.length)) out = out.split(s).join("[REDACTED]");
      return out;
    },
  };
}
