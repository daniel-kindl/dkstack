import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handle } from "../src/app.mjs";

async function makeSite() {
  const dir = await mkdtemp(join(tmpdir(), "sitebox-"));
  await writeFile(join(dir, "style.css"), "body { margin: 0 }");
  await mkdir(join(dir, "img"));
  await writeFile(join(dir, "img", "note.txt"), "hello");
  return dir;
}

test("a css file is served with its type", async () => {
  const dir = await makeSite();
  const res = await handle({ method: "GET", url: "/files/style.css" }, dir);
  assert.equal(res.status, 200);
  assert.equal(res.type, "text/css");
  assert.equal(String(res.body), "body { margin: 0 }");
});

test("a file in a subfolder is served", async () => {
  const dir = await makeSite();
  const res = await handle({ method: "GET", url: "/files/img/note.txt" }, dir);
  assert.equal(res.status, 200);
  assert.equal(String(res.body), "hello");
});

test("a missing file gives 404", async () => {
  const dir = await makeSite();
  const res = await handle({ method: "GET", url: "/files/none.css" }, dir);
  assert.equal(res.status, 404);
});

test("a folder gives 404", async () => {
  const dir = await makeSite();
  const res = await handle({ method: "GET", url: "/files/img" }, dir);
  assert.equal(res.status, 404);
});
