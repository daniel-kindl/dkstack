import assert from "node:assert/strict";
import { test } from "node:test";

import { execFileSync } from "node:child_process";
import { label } from "../label.mjs";
import { panel } from "../panel.mjs";

test("links", () => {
  for (const [path, name] of [
    ["R%26D", "R&D"], ["a%2Fb", "a/b"], ["%2520", "%20"],
    ["A+B", "A+B"], ["%20caf%C3%A9%20", "café"], ["x%23y", "x#y"],
  ]) {
    const url = "https://files.test/team/" + path + "?ref=home#top";
    assert.equal(execFileSync(process.execPath, ["cli.mjs", url], { encoding: "utf8" }), "Folder: " + name + "\n");
  }
});

test("folder names", () => {
  for (const name of ["R%26D", "100%", "A+B", "x%2Fy", "%20"]) {
    assert.equal(label(name), "Folder: " + name);
    assert.equal(panel({ name }).heading, "Folder: " + name);
  }
});
