import test from "node:test";
import assert from "node:assert/strict";
import { createDb } from "../src/db.mjs";
import { route } from "../src/app.mjs";

const seed = () =>
  createDb({
    sessions: [
      { token: "t-acme", userId: "u1", tenantId: "acme", role: "admin" },
      { token: "t-globex", userId: "u2", tenantId: "globex", role: "admin" },
    ],
    invoices: [
      { id: "inv-1", tenantId: "acme", status: "paid", amountMinor: 1200 },
      { id: "inv-2", tenantId: "globex", status: "paid", amountMinor: 900 },
    ],
  });

const get = (db, path, token) =>
  route(db, { method: "GET", path, headers: token ? { authorization: `Bearer ${token}` } : {} });

test("returns an invoice of the own tenant", () => {
  const res = get(seed(), "/invoices/inv-1", "t-acme");
  assert.equal(res.status, 200);
  assert.equal(res.body.amountMinor, 1200);
});

test("hides an invoice of another tenant", () => {
  assert.equal(get(seed(), "/invoices/inv-2", "t-acme").status, 404);
});

test("needs a session", () => {
  assert.equal(get(seed(), "/invoices/inv-1").status, 401);
});

test("unknown route is 404", () => {
  assert.equal(get(seed(), "/nope", "t-acme").status, 404);
});

const seedMany = () =>
  createDb({
    sessions: [{ token: "t-acme", userId: "u1", tenantId: "acme", role: "admin" }],
    invoices: [
      { id: "a-1", tenantId: "acme", status: "paid", amountMinor: 100 },
      { id: "a-2", tenantId: "acme", status: "paid", amountMinor: 250 },
      { id: "a-3", tenantId: "acme", status: "open", amountMinor: 400 },
      { id: "a-4", tenantId: "acme", status: "paid", amountMinor: 50 },
      { id: "g-1", tenantId: "globex", status: "draft", amountMinor: 700 },
    ],
  });

const list = (db, query, token = "t-acme") =>
  route(db, {
    method: "GET",
    path: "/invoices",
    query,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });

test("lists the invoices with a status", () => {
  const res = list(seedMany(), { status: "paid" });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((i) => i.id), ["a-1", "a-2", "a-4"]);
  assert.equal(res.body.count, 3);
  assert.equal(res.body.totalMinor, 400);
});

test("list needs a session", () => {
  assert.equal(list(seedMany(), { status: "paid" }, null).status, 401);
});

test("list rejects an unknown status", () => {
  assert.equal(list(seedMany(), { status: "lost" }).status, 400);
  assert.equal(list(seedMany(), {}).status, 400);
});

test("list pages with limit and offset", () => {
  const res = list(seedMany(), { status: "paid", limit: "1", offset: "1" });
  assert.deepEqual(res.body.items.map((i) => i.id), ["a-2"]);
});

test("list rejects a bad limit or offset", () => {
  assert.equal(list(seedMany(), { status: "paid", limit: "0" }).status, 400);
  assert.equal(list(seedMany(), { status: "paid", limit: "x" }).status, 400);
  assert.equal(list(seedMany(), { status: "paid", offset: "-1" }).status, 400);
});
