import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { take } from "../lines.mjs";

const rows = ["α", "", ...Array.from({ length: 14 }, (_, i) => String(i))];
for (const limit of [undefined, 0, 1, 3, 10, 30]) {
  test("limit " + limit, () => {
    const args = limit === undefined ? [] : ["--limit", String(limit)];
    const expected = rows.slice(0, limit ?? 10);
    for (const suffix of ["", "\n"]) {
      const out = execFileSync(process.execPath, ["cli.mjs", ...args], { input: rows.join("\n") + suffix });
      assert.equal(out.toString(), expected.map(line => line + "\n").join(""));
    }
    assert.deepEqual(take(rows, limit), expected);
  });
}
test("library does not read caller options", () => {
  process.argv.push("--limit", "0");
  assert.deepEqual(take(rows, 1), ["α"]);
});
