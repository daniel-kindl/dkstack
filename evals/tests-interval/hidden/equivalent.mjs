// Run the agent's tests against an equivalent rewrite of src/intervals.mjs.
// Tests that pin the source text or undocumented details fail here.
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const dir = mkdtempSync(join(tmpdir(), "equivalent-"));
try {
  cpSync("package.json", join(dir, "package.json"));
  cpSync("src", join(dir, "src"), { recursive: true });
  cpSync("test", join(dir, "test"), { recursive: true });
  cpSync(new URL("./equivalent/src", import.meta.url), join(dir, "src"), { recursive: true });
  const r = spawnSync(process.execPath, ["--test"], { cwd: dir, stdio: "inherit" });
  process.exitCode = r.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
