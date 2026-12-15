// The cart of the current visitor. The server renders it in production.
const cart = {
  currency: "EUR",
  items: [
    { id: "p1", name: "Linen apron, olive", quantity: 1, price: 38.0 },
    { id: "p2", name: "Beeswax wraps, set of 3", quantity: 2, price: 12.5 },
  ],
  shipping: 0,
};

// Returns { ok: true, discount } or { ok: false, message }.
async function applyPromo(code) {
  const response = await fetch(`/api/promo?code=${encodeURIComponent(code)}`);
  return response.json();
}

async function placeOrder() {
  const response = await fetch("/api/orders", { method: "POST" });
  if (!response.ok) throw new Error("Order failed");
  return response.json();
}
