const money = (cents) => `$${(cents / 100).toFixed(2)}`;

// One row of the invoice list.
export function renderInvoiceRow(invoice) {
  return `<li class="invoice-row" data-id="${invoice.id}">
  <span class="invoice-client">${invoice.client}</span>
  <span class="invoice-due">Due ${invoice.due}</span>
  <span class="invoice-amount">${money(invoice.cents)}</span>
  <button type="button" class="button button-danger" data-action="delete">Delete</button>
</li>`;
}

// The list of invoices.
export function renderInvoiceList(invoices) {
  if (invoices.length === 0) {
    return `<section class="invoice-list empty-state" aria-labelledby="empty-title">
  <h2 id="empty-title" class="empty-title">No invoices yet</h2>
  <p class="empty-text">Add your first invoice to see it here.</p>
  <button type="button" class="button button-primary" data-action="create">Create invoice</button>
</section>`;
  }
  return `<ul class="invoice-list">${invoices.map(renderInvoiceRow).join("")}</ul>`;
}

// The form that adds an invoice.
export function renderInvoiceForm() {
  return `<form class="invoice-form">
  <div class="field"><label for="client">Client</label><input id="client" name="client" required></div>
  <div class="field"><label for="amount">Amount</label><input id="amount" name="amount" inputmode="decimal" required></div>
  <div class="field"><label for="due">Due date</label><input id="due" name="due" type="date" required></div>
  <button type="submit" class="button button-primary">Add</button>
</form>`;
}
