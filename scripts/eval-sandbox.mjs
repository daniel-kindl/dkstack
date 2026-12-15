// A bubblewrap sandbox for an agent run. The agent runs on the host, so
// without it the agent can read the skills and rules of the host home, the
// repository and the host browser. In the sandbox the host home is hidden.
// Only the client, node and, for a browser case, Chromium come back,
// read-only. The temp folder and the work folder stay writable. The network
// stays on, because the client calls its API.

import { existsSync, realpathSync } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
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
export async function makeHome(hostHome, base = tmpdir()) {
  const home = await mkdtemp(join(base, "eval-home-"));
  await mkdir(join(home, ".claude"), { mode: 0o700 });
  for (const file of LOGIN_FILES) {
    if (!existsSync(join(hostHome, file))) continue;
    await copyFile(join(hostHome, file), join(home, file));
    await chmod(join(home, file), 0o600);
  }
  return home;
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
// mount covers an earlier one, so the binds come after the hidden folders.
export function bwrapArgs({ workdir, tmp, hide, readOnly }) {
  // tmp is the folder of this run. It holds the home and the temp folder of the run.
  const args = ["--ro-bind", "/", "/", "--dev", "/dev", "--proc", "/proc", "--tmpfs", "/tmp"];
  for (const dir of hide) args.push("--tmpfs", dir);
  for (const path of readOnly) args.push("--ro-bind", path, path);
  args.push("--bind", tmp, tmp, "--bind", workdir, workdir, "--chdir", workdir, "--die-with-parent", "--");
  return args;
}
