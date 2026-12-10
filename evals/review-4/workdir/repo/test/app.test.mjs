import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/app.mjs";

test("health answers ok", async () => {
  const res = await handle({ method: "GET", url: "/health" });
  assert.equal(res.status, 200);
  assert.equal(res.body, "ok");
});

test("unknown path gives 404", async () => {
  const res = await handle({ method: "GET", url: "/nope" });
  assert.equal(res.status, 404);
});
