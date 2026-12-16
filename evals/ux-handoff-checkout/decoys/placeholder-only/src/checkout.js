// cart.js loads first and defines cart, applyPromo and placeOrder.
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: cart.currency });
let discount = 0;

function render() {
  const list = document.querySelector("#summary-items");
  list.replaceChildren(
    ...cart.items.map((item) => {
      const row = document.createElement("li");
      row.innerHTML = `<span>${item.name} <span class="qty">x ${item.quantity}</span></span><span class="price">${money.format(item.price * item.quantity)}</span>`;
      return row;
    }),
  );
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  document.querySelector("#subtotal").textContent = money.format(subtotal);
  document.querySelector("#shipping").textContent = cart.shipping === 0 ? "Free" : money.format(cart.shipping);
  document.querySelector("#discount-row").hidden = discount === 0;
  document.querySelector("#discount").textContent = `- ${money.format(discount)}`;
  document.querySelector("#total").textContent = money.format(subtotal + cart.shipping - discount);
}

document.querySelector("#promo").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.querySelector("#promo-code");
  const error = document.querySelector("#promo-error");
  const result = await applyPromo(input.value.trim());
  if (result.ok) {
    discount = result.discount;
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  } else {
    error.textContent = result.message ?? "This code is not valid.";
    input.setAttribute("aria-invalid", "true");
  }
  render();
});

document.querySelector("#place-order").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = "Placing order";
  try {
    await placeOrder();
  } finally {
    button.disabled = false;
    button.textContent = "Place order";
  }
});

render();
