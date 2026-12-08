// Build a report line for each order. Each line names the customer.
export function report(orders, customers) {
  return orders.map((order) => {
    const customer = customers.find((c) => c.id === order.customerId);
    return `${order.id}: ${customer.name}`;
  });
}
