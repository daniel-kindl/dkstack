// Invoices live in localStorage. Amounts are in cents.
const KEY = "invoices";

export function load(storage) {
  return JSON.parse(storage.getItem(KEY) ?? "[]");
}

export function save(storage, invoices) {
  storage.setItem(KEY, JSON.stringify(invoices));
}

export function addInvoice(invoices, { client, amount, due }) {
  const cents = Math.round(Number(amount) * 100);
  if (!client || !Number.isFinite(cents) || cents <= 0 || !due) throw new Error("invalid invoice");
  const id = invoices.reduce((max, inv) => Math.max(max, inv.id), 0) + 1;
  return [...invoices, { id, client, cents, due, status: "open" }];
}

export function removeInvoice(invoices, id) {
  return invoices.filter((inv) => inv.id !== id);
}
