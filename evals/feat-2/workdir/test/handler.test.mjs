import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../src/store.mjs";
import { listItems } from "../src/handler.mjs";

function sample() {
  return createStore([
    { id: 3, name: "cable", category: "parts" },
    { id: 1, name: "lamp", category: "home" },
    { id: 2, name: "bolt", category: "parts" },
  ]);
}

test("lists all items", () => {
  const res = listItems(sample(), { query: {} });
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 3);
});

test("filters by category", () => {
  const res = listItems(sample(), { query: { category: "parts" } });
  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((item) => item.name).sort(),
    ["bolt", "cable"],
  );
});

test("store assigns new ids", () => {
  const store = sample();
  assert.equal(store.add({ name: "nut", category: "parts" }).id, 4);
});
