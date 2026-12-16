import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";

function run(commands) {
  const input = JSON.stringify(commands);
  return JSON.parse(execFileSync(process.execPath, ["cli.mjs"], { input }));
}

for (const seed of [71, 812, 9831, 55122]) {
  test("session " + seed, () => {
    let state = seed;
    function pick(items) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return items[Math.floor(state / 2 ** 32 * items.length)];
    }
    const commands = [];
    const expected = [];
    const history = [[]];
    let cursor = 0;
    for (let i = 0; i < 250; i++) {
      const action = pick(["add", "add", "next", "next", "play", "undo", "redo"]);
      const title = pick(["A", "B", "C", "D"]);
      commands.push(["add", "next"].includes(action) ? [action, title] : [action], ["list"]);
      const next = history[cursor].slice();
      if (action === "undo") cursor = Math.max(0, cursor - 1);
      else if (action === "redo") cursor = Math.min(history.length - 1, cursor + 1);
      else {
        if (action === "add") next.push(title);
        if (action === "play") next.shift();
        if (action === "next" && next.includes(title)) {
          next.splice(next.indexOf(title), 1);
          next.unshift(title);
        }
        if (JSON.stringify(next) !== JSON.stringify(history[cursor])) {
          history.splice(++cursor, Infinity, next);
        }
      }
      expected.push(history[cursor]);
    }
    const actual = run(commands);
    assert.equal(actual.length, expected.length);
    expected.forEach((songs, i) => assert.deepEqual(actual[i], songs, "step " + i));
  });
}
