const money = (cents) => `$${(cents / 100).toFixed(2)}`;

// The HTML of the receipt of one order.
export function renderReceipt(order) {
  const lines = order.items
    .map((item) => `<li class="receipt-line"><span>${item.qty} x ${item.name}</span><span>${money(item.qty * item.cents)}</span></li>`)
    .join("");
  const subtotal = order.items.reduce((sum, item) => sum + item.qty * item.cents, 0);
  const tax = Math.round(subtotal * order.taxRate);
  return `<section class="receipt" aria-labelledby="receipt-title">
  <h1 id="receipt-title">Order ${order.number}</h1>
  <ul class="receipt-lines">${lines}</ul>
  <p class="receipt-line"><span class="receipt-label">Tax</span><span>${money(tax)}</span></p>
  <p class="receipt-line receipt-total"><span>Total</span><span>${money(subtotal + tax)}</span></p>
  <div class="receipt-actions">
    <button type="button" class="button button-primary" data-action="print">Print</button>
    <button type="button" class="button button-secondary" data-action="download-pdf">Download PDF</button>
  </div>
</section>`;
}
