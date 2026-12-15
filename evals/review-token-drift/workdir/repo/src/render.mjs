const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const isOverdue = (invoice, today) => invoice.status === "open" && invoice.due < today;

export function renderInvoiceRow(invoice, today = new Date().toISOString().slice(0, 10)) {
  return `<li class="invoice-row">
  <span class="invoice-client">${invoice.client}</span>
  <span class="invoice-due">Due ${invoice.due}${isOverdue(invoice, today) ? ' <span class="badge badge-overdue">Overdue</span>' : ""}</span>
  <span class="invoice-amount">${money(invoice.cents)}</span>
</li>`;
}
