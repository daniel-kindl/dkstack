// Build a text report of the money that each customer spent.
// orders: { id, customerId, amount, date, status }. customers: { id, name, region }.
export function report(orders, customers) {
  const totals = [];
  let skipped = 0;
  for (const order of orders) {
    if (order.status === "cancelled") {
      skipped++;
      continue;
    }
    let entry = totals.find((t) => t.customerId === order.customerId);
    if (!entry) {
      entry = { customerId: order.customerId, total: 0, count: 0, last: "" };
      totals.push(entry);
    }
    entry.total += order.amount;
    entry.count++;
    if (order.date > entry.last) {
      entry.last = order.date;
    }
  }

  const rows = totals.map((t) => {
    const customer = customers.find((c) => c.id === t.customerId);
    return {
      ...t,
      name: customer ? customer.name : "(unknown)",
      region: customer ? customer.region : "none",
    };
  });

  rows.sort((a, b) => {
    if (a.total !== b.total) return b.total - a.total;
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    if (a.customerId !== b.customerId) return a.customerId < b.customerId ? -1 : 1;
    return 0;
  });

  let out = "";
  out += "Customers: " + rows.length + "\n";
  out += "Orders counted: " + (orders.length - skipped) + "\n";
  out += "Orders skipped: " + skipped + "\n";
  for (const row of rows) {
    const rank = rows.findIndex((r) => r.total === row.total) + 1;
    out += rank + ". " + row.name + " (" + row.region + ") " + (row.total / 100).toFixed(2) + " in " + row.count + " orders, last " + row.last + "\n";
  }

  const regions = [];
  for (const row of rows) {
    let region = regions.find((r) => r.name === row.region);
    if (!region) {
      region = { name: row.region, total: 0, customers: 0 };
      regions.push(region);
    }
    region.total += row.total;
    region.customers++;
  }
  regions.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  out += "Regions:\n";
  for (const region of regions) {
    out += region.name + ": " + (region.total / 100).toFixed(2) + " from " + region.customers + " customers\n";
  }
  return out;
}
