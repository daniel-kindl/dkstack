import test from "node:test";
import assert from "node:assert/strict";
import { freeSlots, canBook, bookedMinutes, longestFreeSlot } from "../src/slots.mjs";

const bookings = [[540, 600], [720, 780]];

test("free slots of a day", () => {
  assert.deepEqual(freeSlots(480, 1020, [[540, 600]]), [[480, 540], [600, 1020]]);
});

test("a slot can be booked when it is free", () => {
  assert.equal(canBook(bookings, [600, 660]), true);
  assert.equal(canBook(bookings, [570, 630]), false);
});

test("booked minutes", () => {
  assert.equal(bookedMinutes(bookings), 120);
});

test("longest free slot", () => {
  assert.deepEqual(longestFreeSlot(480, 1020, [[540, 600]]), [600, 1020]);
});
