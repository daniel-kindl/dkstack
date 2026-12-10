import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.mjs";
import { deepMerge } from "../src/merge.mjs";

const defaults = { port: 80, log: { level: "info", file: "app.log" }, tags: ["a"] };

test("user values replace defaults", () => {
  const cfg = loadConfig(defaults, '{"port": 8080}');
  assert.equal(cfg.port, 8080);
  assert.equal(cfg.log.level, "info");
});

test("nested objects merge", () => {
  const cfg = loadConfig(defaults, '{"log": {"level": "debug"}}');
  assert.deepEqual(cfg.log, { level: "debug", file: "app.log" });
});

test("arrays are replaced", () => {
  assert.deepEqual(loadConfig(defaults, '{"tags": ["b", "c"]}').tags, ["b", "c"]);
});

test("the defaults object is not changed", () => {
  loadConfig(defaults, '{"log": {"level": "warn"}}');
  assert.equal(defaults.log.level, "info");
});

test("deepMerge adds new nested keys", () => {
  assert.deepEqual(deepMerge({}, { a: { b: 1 } }), { a: { b: 1 } });
});
