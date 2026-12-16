import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

test("retry and reopen", async t => {
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  async function start() {
    const child = spawn(process.execPath, ["src/server.mjs"], {
      env: { ...process.env, PORT: "0", DATA_FILE: join(dir, "data.json") },
    });
    t.after(() => child.kill());
    const [url] = await once(child.stdout, "data");
    return { child, url: new URL("/notes", url.toString().trim()).href };
  }

  const { child, url } = await start();
  const note = { id: "n1", text: "milk" };
  const post = () => fetch(url, { method: "POST", body: JSON.stringify(note) });
  assert.equal((await fetch(url + "/absent")).status, 404);
  assert.equal((await post()).status, 201);
  assert.equal((await post()).status, 200);
  assert.deepEqual(await (await fetch(url)).json(), [note]);
  child.kill();
  await once(child, "exit");
  const next = await start();
  assert.deepEqual(await (await fetch(next.url + "/n1")).json(), note);
});
