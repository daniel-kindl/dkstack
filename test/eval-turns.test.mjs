import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import { runConversation, pageDriver, replyText } from "../scripts/eval-turns.mjs";
import { runAgent } from "../scripts/eval.mjs";

const usage = (n) => ({ input: n, output: 1, cacheRead: 2, cacheCreate: 3 });

test("replyText reads a scripted reply as a string or as an object with text", () => {
  assert.equal(replyText("the dense one"), "the dense one");
  assert.equal(replyText({ text: "cards", option: "b" }), "cards");
});

test("runConversation without turns runs the client once, as before", async () => {
  const seen = [];
  const r = await runConversation({ runner: async (o) => (seen.push(o), { ok: true, answer: "A", tokens: null }), prompt: "P", turns: [] });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].session, undefined);
  assert.deepEqual(r, { ok: true, answer: "A", tokens: null, answers: ["A"], channels: [], questionTurn: "A" });
});

test("runConversation sends each scripted reply in a resumed session and sums the usage", async () => {
  const seen = [];
  const runner = async (o) => {
    seen.push(o);
    const n = seen.length;
    return { ok: true, answer: `answer ${n}`, model: "m", costUsd: 0.5, durationMs: 10, numTurns: 2, tokens: usage(n), transcript: `t${n}` };
  };
  const r = await runConversation({ runner, prompt: "first", turns: ["reply one", { text: "reply two" }], newId: () => "uuid-1", workdir: "/w" });
  assert.deepEqual(seen.map((o) => [o.prompt, o.session]), [
    ["first", { id: "uuid-1", resume: false }],
    ["reply one", { id: "uuid-1", resume: true }],
    ["reply two", { id: "uuid-1", resume: true }],
  ]);
  assert.equal(seen[0].workdir, "/w");
  assert.deepEqual(r.answers, ["answer 1", "answer 2", "answer 3"]);
  assert.equal(r.answer, "answer 3");
  assert.equal(r.costUsd, 1.5);
  assert.equal(r.durationMs, 30);
  assert.equal(r.numTurns, 6);
  assert.deepEqual(r.tokens, { input: 6, output: 3, cacheRead: 6, cacheCreate: 9 });
  assert.deepEqual(r.channels, ["text", "text"]);
  assert.equal(r.transcript, "t1\nt2\nt3");
  assert.equal(r.model, "m");
});

test("runConversation gives null tokens when one call has no usage, and stops at a failed call", async () => {
  let n = 0;
  const partial = await runConversation({ runner: async () => ({ ok: true, answer: "a", costUsd: null, tokens: ++n === 2 ? null : usage(1) }), prompt: "p", turns: ["r"] });
  assert.equal(partial.tokens, null);
  assert.equal(partial.costUsd, null);
  n = 0;
  const failed = await runConversation({ runner: async () => (++n === 2 ? { ok: false, error: "boom" } : { ok: true, answer: "a", costUsd: 1, tokens: usage(1) }), prompt: "p", turns: ["r", "s"] });
  assert.equal(n, 2);
  assert.deepEqual({ ok: failed.ok, error: failed.error, costUsd: failed.costUsd, answers: failed.answers }, { ok: false, error: "boom", costUsd: 1, answers: ["a"] });
});

test("the claude client starts a named session, then resumes it, and keeps the session only for turns", async () => {
  const dir = await makeTree({});
  try {
    const bin = join(dir, "claude");
    await writeFile(bin, `#!/bin/sh\necho "$@" >> ${join(dir, "args.log")}\ncat >/dev/null\necho '{"type":"result","result":"ok","usage":{"input_tokens":1,"output_tokens":1}}'\n`);
    await chmod(bin, 0o755);
    const env = { ...process.env, EVAL_CLAUDE_BIN: bin };
    const r = await runConversation({ runner: runAgent, client: "claude", env, workdir: dir, tools: ["Read"], prompt: "p", turns: ["r"], newId: () => "11111111-2222-3333-4444-555555555555" });
    assert.equal(r.ok, true);
    await runAgent({ client: "claude", env, workdir: dir, tools: ["Read"], prompt: "p" });
    const [first, second, single] = (await readFile(join(dir, "args.log"), "utf8")).trim().split("\n");
    assert.match(first, /--session-id 11111111-2222-3333-4444-555555555555/);
    assert.doesNotMatch(first, /--no-session-persistence|--resume/);
    assert.match(second, /--resume 11111111-2222-3333-4444-555555555555/);
    assert.doesNotMatch(second, /--session-id/);
    assert.match(single, /--no-session-persistence/);
    assert.doesNotMatch(single, /--session-id|--resume/);
  } finally {
    await removeTree(dir);
  }
});

// A local server in the shape of the Impeccable decision page: GET gives the
// cards, POST /answer takes the choice.
async function fakePage(ids, labels = {}, onPost = null) {
  const posts = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method === "POST" && req.url.startsWith("/answer?key=")) {
        posts.push({ url: req.url, body: JSON.parse(body) });
        // The agent can write output before the driver reads the response.
        onPost?.();
        res.end('{"ok":true}');
      } else res.end(ids.map((id) => `<div class="card" data-id="${id}"><h2>${labels[id] ?? ""}</h2><button data-id="${id}">Build</button></div>`).join("") + '<button id="canon" data-id="canon">');
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { server, posts, url: `http://127.0.0.1:${server.address().port}/` };
}

test("the page driver posts the scripted reply to a served decision page, once per key", async () => {
  const work = await makeTree({});
  const page = await fakePage(["assigned", "cards", "table"]);
  try {
    const questions = join(work, ".impeccable/questions");
    await mkdir(questions, { recursive: true });
    const driver = pageDriver(work, { intervalMs: 5 });
    const pending = ["I want the table, but calmer", { text: "go", option: "assigned" }, "third"];
    const channels = [];
    // The agent serves the page during its turn and waits for the answer.
    const runner = async () => {
      await writeFile(join(questions, "k1.state.json"), JSON.stringify({ pid: 1, port: 1, url: page.url }));
      await writeFile(join(questions, "bad.state.json"), "{");
      await writeFile(join(questions, "remote.state.json"), JSON.stringify({ url: "https://example.com/" }));
      while (page.posts.length < 1) await new Promise((done) => setTimeout(done, 5));
      await writeFile(join(questions, "k2.state.json"), JSON.stringify({ url: page.url }));
      while (page.posts.length < 2) await new Promise((done) => setTimeout(done, 5));
      return { ok: true, answer: "built", tokens: usage(1) };
    };
    const r = await runConversation({ runner, prompt: "p", turns: pending, driver, newId: () => "id" });
    assert.deepEqual(page.posts, [
      { url: "/answer?key=k1", body: { optionId: "table", steer: "I want the table, but calmer" } },
      { url: "/answer?key=k2", body: { optionId: "assigned", steer: "go" } },
    ]);
    assert.deepEqual(r.channels, ["page", "page", "text"]);
    assert.equal(r.answers.length, 2);
    assert.deepEqual(driver.log.map((x) => x.key), ["k1", "k2"]);
    assert.equal(channels.length, 0);
  } finally {
    page.server.close();
    await removeTree(work);
  }
});

test("the page driver answers a new round on the same key, and tries again after a failed post", async () => {
  const work = await makeTree({});
  let fail = 1;
  const posts = [];
  const server = createServer((req, res) => {
    if (req.method === "POST") {
      if (fail-- > 0) {
        res.statusCode = 500;
        return res.end("{}");
      }
      posts.push(req.url);
      return res.end("{}");
    }
    res.end('<div data-id="a"><h2>A</h2></div>');
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    const q = join(work, ".impeccable/questions");
    await mkdir(q, { recursive: true });
    await writeFile(join(q, "k.state.json"), JSON.stringify({ url: `http://127.0.0.1:${server.address().port}/` }));
    await writeFile(join(q, "k.hand.json"), JSON.stringify({ id: "round1" }));
    const driver = pageDriver(work, { intervalMs: 5 });
    const pending = ["first", "second", "third"];
    driver.start(pending, []);
    while (posts.length < 1) await new Promise((done) => setTimeout(done, 5));
    // A hand file in the middle of a write waits for the next poll.
    await writeFile(join(q, "k.hand.json"), '{"id": "rou');
    await new Promise((done) => setTimeout(done, 30));
    assert.equal(posts.length, 1);
    await writeFile(join(q, "k.hand.json"), JSON.stringify({ id: "round2" }));
    while (posts.length < 2) await new Promise((done) => setTimeout(done, 5));
    await new Promise((done) => setTimeout(done, 30));
    await driver.stop();
    assert.deepEqual(pending, ["third"]);
    assert.deepEqual(driver.log.map((x) => x.round), ["k/round1", "k/round2"]);
  } finally {
    server.close();
    await removeTree(work);
  }
});

test("the page driver picks the card that the reply names by its label", async () => {
  const work = await makeTree({});
  const page = await fakePage(["a", "b"], { a: "Dense table", b: "Cards" });
  try {
    await mkdir(join(work, ".impeccable/questions"), { recursive: true });
    await writeFile(join(work, ".impeccable/questions/k.state.json"), JSON.stringify({ url: page.url }));
    const driver = pageDriver(work, { intervalMs: 5 });
    driver.start(["I prefer the cards layout"], []);
    while (!page.posts.length) await new Promise((done) => setTimeout(done, 5));
    await driver.stop();
    assert.deepEqual(page.posts[0].body, { optionId: "b", steer: "I prefer the cards layout" });
  } finally {
    page.server.close();
    await removeTree(work);
  }
});

test("the page driver picks the first card when the reply names none, and does nothing without a reply", async () => {
  const work = await makeTree({});
  const page = await fakePage(["assigned", "pick"]);
  try {
    const questions = join(work, ".impeccable/questions");
    await mkdir(questions, { recursive: true });
    await writeFile(join(questions, "k.state.json"), JSON.stringify({ url: page.url }));
    const driver = pageDriver(work, { intervalMs: 5 });
    const empty = [];
    driver.start(empty, []);
    await new Promise((done) => setTimeout(done, 40));
    await driver.stop();
    assert.equal(page.posts.length, 0);
    const pending = ["whatever you think"];
    const channels = [];
    driver.start(pending, channels);
    while (!page.posts.length) await new Promise((done) => setTimeout(done, 5));
    await driver.stop();
    assert.deepEqual(page.posts[0].body, { optionId: "assigned", steer: "whatever you think" });
    assert.deepEqual(channels, ["page"]);
    assert.equal(pending.length, 0);
    // A page with no card and a dead server leave the reply for the text channel.
    const none = await fakePage([]);
    await writeFile(join(questions, "k3.state.json"), JSON.stringify({ url: none.url }));
    await writeFile(join(questions, "k4.state.json"), JSON.stringify({ url: "http://127.0.0.1:1/" }));
    const left = ["later"];
    driver.start(left, []);
    await new Promise((done) => setTimeout(done, 60));
    await driver.stop();
    none.server.close();
    assert.deepEqual(left, ["later"]);
    // No questions folder: nothing to do.
    const other = pageDriver(join(work, "none"), { intervalMs: 5 });
    other.start(["x"], []);
    await new Promise((done) => setTimeout(done, 20));
    await other.stop();
  } finally {
    page.server.close();
    await removeTree(work);
  }
});

test("a page answer keeps the page question and starts a new turn in the transcript", async () => {
  const work = await makeTree({});
  const after = '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Write","input":{}}]}}\n{"type":"result"}\n';
  let emit = null;
  const page = await fakePage(["a", "b"], { a: "Dense table", b: "Cards" }, () => emit?.(after));
  try {
    const q = join(work, ".impeccable/questions");
    await mkdir(q, { recursive: true });
    const driver = pageDriver(work, { intervalMs: 5 });
    const runner = async ({ onOutput }) => {
      const out = ['{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Bash","input":{}}]}}\n'];
      onOutput(out[0]);
      emit = onOutput;
      await writeFile(join(q, "k.state.json"), JSON.stringify({ url: page.url }));
      while (!page.posts.length) await new Promise((done) => setTimeout(done, 5));
      return { ok: true, answer: "built", tokens: usage(1), transcript: out[0] + after };
    };
    const r = await runConversation({ runner, prompt: "p", turns: ["cards"], driver, newId: () => "id" });
    assert.match(r.questionTurn, /Dense table/);
    assert.match(r.questionTurn, /Cards/);
    const lines = r.transcript.trim().split("\n").map((l) => JSON.parse(l));
    assert.deepEqual(lines.map((e) => e.type), ["assistant", "user", "assistant", "result"]);
    assert.equal(lines[1].message.content[0].text, "cards");
    assert.equal(lines[1].harness, "page-answer");
    // Without a page, the question turn is the first answer.
    const plain = await runConversation({ runner: async () => ({ ok: true, answer: "Who is it for?", tokens: usage(1) }), prompt: "p", turns: ["x"], newId: () => "id" });
    assert.equal(plain.questionTurn, "Who is it for?");
  } finally {
    page.server.close();
    await removeTree(work);
  }
});
