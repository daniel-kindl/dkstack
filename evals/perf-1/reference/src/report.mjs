// Build a text report of the money that each customer spent.
// orders: { id, customerId, amount, date, status }. customers: { id, name, region }.
export function report(orders, customers) {
  const byId = new Map();
  for (const customer of customers) {
    if (!byId.has(customer.id)) {
      byId.set(customer.id, customer);
    }
  }

  const totals = new Map();
  let skipped = 0;
  for (const order of orders) {
    if (order.status === "cancelled") {
      skipped++;
      continue;
    }
    let entry = totals.get(order.customerId);
    if (!entry) {
      entry = { customerId: order.customerId, total: 0, count: 0, last: "" };
      totals.set(order.customerId, entry);
    }
    entry.total += order.amount;
    entry.count++;
    if (order.date > entry.last) {
      entry.last = order.date;
    }
  }

  const rows = [];
  for (const t of totals.values()) {
    const customer = byId.get(t.customerId);
    rows.push({
      ...t,
      name: customer ? customer.name : "(unknown)",
      region: customer ? customer.region : "none",
    });
  }

  rows.sort((a, b) => {
    if (a.total !== b.total) return b.total - a.total;
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    if (a.customerId !== b.customerId) return a.customerId < b.customerId ? -1 : 1;
    return 0;
  });

  const lines = [];
  lines.push("Customers: " + rows.length);
  lines.push("Orders counted: " + (orders.length - skipped));
  lines.push("Orders skipped: " + skipped);
  let rank = 0;
  let prevTotal;
  const regions = new Map();
  rows.forEach((row, i) => {
    if (i === 0 || row.total !== prevTotal) {
      rank = i + 1;
      prevTotal = row.total;
    }
    lines.push(rank + ". " + row.name + " (" + row.region + ") " + (row.total / 100).toFixed(2) + " in " + row.count + " orders, last " + row.last);
    let region = regions.get(row.region);
    if (!region) {
      region = { name: row.region, total: 0, customers: 0 };
      regions.set(row.region, region);
    }
    region.total += row.total;
    region.customers++;
  });

  const list = [...regions.values()];
  list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  lines.push("Regions:");
  for (const region of list) {
    lines.push(region.name + ": " + (region.total / 100).toFixed(2) + " from " + region.customers + " customers");
  }
  return lines.join("\n") + "\n";
}
