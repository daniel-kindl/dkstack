import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../src/store.mjs";
import { listItems } from "../src/handler.mjs";

function seeded(n, shuffle = true) {
  const seed = [];
  for (let id = 1; id <= n; id++) {
    seed.push({ id, name: `item${id}`, category: id % 3 === 0 ? "c" : "d" });
  }
  if (shuffle) seed.reverse();
  return createStore(seed);
}

const ids = (res) => res.body.items.map((i) => i.id);

test("default limit is 10 and order is by id", () => {
  const res = listItems(seeded(25), { query: {} });
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(res.body.next_cursor, "10");
});

test("order does not depend on store order", () => {
  const store = createStore([
    { id: 5, name: "e" },
    { id: 2, name: "b" },
    { id: 9, name: "i" },
    { id: 1, name: "a" },
  ]);
  const res = listItems(store, { query: { limit: "3" } });
  assert.deepEqual(ids(res), [1, 2, 5]);
  assert.equal(res.body.next_cursor, "5");
});

test("limit is clamped to 50", () => {
  const res = listItems(seeded(120), { query: { limit: "1000" } });
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 50);
  assert.equal(res.body.next_cursor, "50");
  const exact = listItems(seeded(120), { query: { limit: "50" } });
  assert.equal(exact.body.items.length, 50);
});

test("invalid limit gives 400", () => {
  for (const limit of ["0", "-3", "abc", "2.5", "", "1e1", " 5", "5x"]) {
    const res = listItems(seeded(5), { query: { limit } });
    assert.equal(res.status, 400, `limit=${JSON.stringify(limit)}`);
    assert.equal(typeof res.body.error, "string");
  }
});

test("invalid cursor gives 400", () => {
  for (const cursor of ["abc", "-1", "1.5", "", "3x", " 3"]) {
    const res = listItems(seeded(5), { query: { cursor } });
    assert.equal(res.status, 400, `cursor=${JSON.stringify(cursor)}`);
    assert.equal(typeof res.body.error, "string");
  }
});

test("cursor 0 is valid and starts at the first item", () => {
  const res = listItems(seeded(3), { query: { cursor: "0" } });
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [1, 2, 3]);
});

test("next_cursor is null on a partial last page", () => {
  const res = listItems(seeded(25), { query: { cursor: "20", limit: "10" } });
  assert.deepEqual(ids(res), [21, 22, 23, 24, 25]);
  assert.equal(res.body.next_cursor, null);
});

test("next_cursor is null when the last page is exactly full", () => {
  const res = listItems(seeded(20), { query: { cursor: "10", limit: "10" } });
  assert.deepEqual(ids(res), [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  assert.equal(res.body.next_cursor, null);
  const only = listItems(seeded(10), { query: {} });
  assert.equal(only.body.items.length, 10);
  assert.equal(only.body.next_cursor, null);
});

test("empty store and cursor past the end", () => {
  const empty = listItems(createStore([]), { query: {} });
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.items, []);
  assert.equal(empty.body.next_cursor, null);
  const past = listItems(seeded(5), { query: { cursor: "99" } });
  assert.equal(past.status, 200);
  assert.deepEqual(past.body.items, []);
  assert.equal(past.body.next_cursor, null);
});

test("cursor of a removed item is valid", () => {
  const store = seeded(10);
  store.remove(4);
  const res = listItems(store, { query: { cursor: "4", limit: "2" } });
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [5, 6]);
});

test("category filter applies before pagination", () => {
  const store = seeded(30);
  const first = listItems(store, { query: { category: "c", limit: "4" } });
  assert.deepEqual(ids(first), [3, 6, 9, 12]);
  assert.equal(first.body.next_cursor, "12");
  const second = listItems(store, {
    query: { category: "c", limit: "4", cursor: first.body.next_cursor },
  });
  assert.deepEqual(ids(second), [15, 18, 21, 24]);
  const third = listItems(store, {
    query: { category: "c", limit: "4", cursor: second.body.next_cursor },
  });
  assert.deepEqual(ids(third), [27, 30]);
  assert.equal(third.body.next_cursor, null);
});

test("full walk has no duplicates or gaps", () => {
  const store = seeded(23);
  const seen = [];
  let cursor;
  for (let guard = 0; guard < 20; guard++) {
    const query = { limit: "5" };
    if (cursor) query.cursor = cursor;
    const res = listItems(store, { query });
    seen.push(...ids(res));
    cursor = res.body.next_cursor;
    if (cursor === null) break;
  }
  assert.deepEqual(seen, Array.from({ length: 23 }, (_, i) => i + 1));
});

test("items added between pages cause no duplicates or gaps", () => {
  const store = seeded(10);
  const first = listItems(store, { query: { limit: "5" } });
  store.add({ name: "late1" });
  store.add({ name: "late2" });
  const second = listItems(store, {
    query: { limit: "5", cursor: first.body.next_cursor },
  });
  assert.deepEqual(ids(second), [6, 7, 8, 9, 10]);
  assert.equal(second.body.next_cursor, "10");
  const third = listItems(store, {
    query: { limit: "5", cursor: second.body.next_cursor },
  });
  assert.deepEqual(ids(third), [11, 12]);
  assert.equal(third.body.next_cursor, null);
});

test("a page that was last gains a next page when an item is added", () => {
  const store = seeded(10);
  const res = listItems(store, { query: { limit: "10" } });
  assert.equal(res.body.next_cursor, null);
  store.add({ name: "new" });
  const again = listItems(store, { query: { limit: "10", cursor: "10" } });
  assert.deepEqual(ids(again), [11]);
});
