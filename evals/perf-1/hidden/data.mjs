// Seeded random data for the tests.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeData(seed, nOrders, nCustomers, opts = {}) {
  const rand = rng(seed);
  const int = (n) => Math.floor(rand() * n);
  const names = ["Ana", "Bo", "Cy", "Di", "Eli", "Fay", "Gus", "Hal"];
  const regions = ["north", "south", "east", "west", "none", "centre"];
  const customers = [];
  for (let i = 0; i < nCustomers; i++) {
    const id = opts.dupIds && rand() < 0.1 ? int(nCustomers) : i + 1;
    customers.push({ id, name: names[int(names.length)] + (opts.manyNames ? int(nCustomers) : ""), region: regions[int(regions.length)] });
  }
  const orders = [];
  for (let i = 0; i < nOrders; i++) {
    const missing = rand() < 0.05;
    orders.push({
      id: i + 1,
      customerId: missing ? nCustomers + 1 + int(50) : int(nCustomers) + 1,
      amount: opts.fraction ? Math.round(rand() * 100000) / 100 / 3 : (opts.fewAmounts ? (int(3) + 1) * 100 : int(100000)),
      date: "2026-" + String(int(12) + 1).padStart(2, "0") + "-" + String(int(28) + 1).padStart(2, "0"),
      status: rand() < 0.1 ? "cancelled" : "paid",
    });
  }
  return { orders, customers };
}
