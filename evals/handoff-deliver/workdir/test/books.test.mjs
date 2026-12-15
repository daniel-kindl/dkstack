import { test } from "node:test";
import assert from "node:assert/strict";
import { filterBooks, status } from "../src/books.mjs";

const books = [{ stock: 7 }, { stock: 2 }, { stock: 0 }];

test("status splits in, low and out", () => {
  assert.deepEqual(books.map(status), ["in", "low", "out"]);
});

test("filterBooks keeps the books with the status", () => {
  assert.equal(filterBooks(books, "low").length, 1);
  assert.equal(filterBooks(books, "all").length, 3);
});
