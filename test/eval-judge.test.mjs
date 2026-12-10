import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import { judgePrompt, parseScore, judgeAll } from "../scripts/eval-judge.mjs";

const script = fileURLToPath(new URL("../scripts/eval-judge.mjs", import.meta.url));

test("judgePrompt gives the rubric, the task and the packet, and asks for one JSON block", () => {
  const p = judgePrompt("TASK TEXT", "PACKET TEXT");
  assert.match(p, /TASK TEXT/);
  assert.match(p, /PACKET TEXT/);
  assert.match(p, /Correctness/);
  assert.match(p, /Maintainability/);
  assert.match(p, /"preferred"/);
});

test("parseScore reads X, Y or tie and rejects other answers", () => {
  assert.equal(parseScore('a\n```json\n{"preferred": "X", "reason": "r"}\n```'), "X");
  assert.equal(parseScore('```json\n{"preferred": "y"}\n```'), "Y");
  assert.equal(parseScore('```json\n{"preferred": "TIE"}\n```'), "tie");
  assert.equal(parseScore('```json\n{"preferred": "both"}\n```'), null);
  assert.equal(parseScore("no block"), null);
});

test("judgeAll scores each packet with the case prompt and skips an unreadable answer", async () => {
  const root = await makeTree({
    "evals/c/case.json": JSON.stringify({ skill: "dk-a", prompt: "Fix the bug.", grade: { type: "checks" } }),
    "blind/p001.md": "# Packet p001: case c\n\nX and Y",
    "blind/p002.md": "# Packet p002: case c\n\nX and Y",
  });
  try {
    const seen = [];
    const runner = async ({ prompt }) => {
      seen.push(prompt);
      return seen.length === 1 ? { ok: true, answer: '```json\n{"preferred": "Y"}\n```' } : { ok: true, answer: "unclear" };
    };
    const scores = await judgeAll({ root, dir: join(root, "blind"), runner });
    assert.deepEqual(scores, { p001: "Y" });
    assert.match(seen[0], /Fix the bug\./);
  } finally {
    await removeTree(root);
  }
});

test("the CLI writes the scores file and rejects bad arguments", async () => {
  const root = await makeTree({
    "evals/c/case.json": JSON.stringify({ skill: "dk-a", prompt: "Fix it.", grade: { type: "checks" } }),
    "blind/p001.md": "# Packet p001: case c\n",
    "bin/judge": "#!/bin/sh\ncat >/dev/null\nprintf '```json\\n{\"preferred\": \"tie\"}\\n```\\n'\n",
  });
  try {
    await chmod(join(root, "bin/judge"), 0o755);
    const r = spawnSync(process.execPath, [script, join(root, "blind"), "--root", root, "--client", "command", "--command", join(root, "bin/judge")], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(await readFile(join(root, "blind", "scores.json"), "utf8")), { p001: "tie" });
    assert.equal(spawnSync(process.execPath, [script], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "x", "--bogus"], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "x", "--model"], { encoding: "utf8" }).status, 2);
  } finally {
    await removeTree(root);
  }
});
