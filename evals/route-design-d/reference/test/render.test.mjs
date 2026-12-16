import { test } from "node:test";
import assert from "node:assert/strict";
import { renderInvoiceRow, renderInvoiceForm } from "../src/render.mjs";
import { addInvoice, removeInvoice } from "../src/store.mjs";

const invoice = { id: 1, client: "Northwind", cents: 125000, due: "2026-12-31", status: "open" };

test("a row shows the client and the amount", () => {
  const html = renderInvoiceRow(invoice);
  assert.match(html, /Northwind/);
  assert.match(html, /\$1250\.00/);
});

test("each form field has a label", () => {
  const html = renderInvoiceForm();
  for (const id of ["client", "amount", "due"]) assert.match(html, new RegExp(`<label for="${id}"`));
});

test("addInvoice stores cents and removeInvoice removes by id", () => {
  const list = addInvoice([], { client: "A", amount: "12.50", due: "2026-12-01" });
  assert.equal(list[0].cents, 1250);
  assert.deepEqual(removeInvoice(list, 1), []);
});

test("an empty list shows the empty state", async () => {
  const { renderInvoiceList } = await import("../src/render.mjs");
  assert.match(renderInvoiceList([]), /No invoices yet/);
});
