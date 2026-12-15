// Loads the orders every 60 seconds.
const rows = document.querySelector("#rows");
let orders = [];

function render(list) {
  rows.innerHTML = list
    .map(
      (o) => `<tr>
  <td><input type="checkbox" value="${o.id}" aria-label="Select order ${o.id}"></td>
  <td>${o.id}</td><td>${o.ref}</td><td>${o.customerId}</td><td>${o.warehouse}</td>
  <td>${o.items}</td><td>${o.weight}</td><td>${o.carrier}</td>
  <td>${o.createdAt}</td><td>${o.updatedAt}</td><td>${o.customer}</td><td>${o.shipBy}</td>
  <td><span class="dot ${o.status}" title="${o.status}"></span></td>
</tr>`,
    )
    .join("");
}

async function load() {
  try {
    const response = await fetch("/api/orders");
    orders = await response.json();
    render(orders);
  } catch (error) {
    console.error("refresh failed", error);
  }
}

document.querySelector("#search-go").addEventListener("click", () => {
  const q = document.querySelector("#search").value.toLowerCase();
  render(orders.filter((o) => JSON.stringify(o).toLowerCase().includes(q)));
});

document.querySelector("#cancel-selected").addEventListener("click", async () => {
  if (!confirm("Cancel the selected orders?")) return;
  const ids = [...document.querySelectorAll("#rows input:checked")].map((box) => box.value);
  await fetch("/api/orders/cancel", { method: "POST", body: JSON.stringify(ids) });
  load();
});

document.querySelector("#export").addEventListener("click", () => window.location.assign("/api/orders.csv"));

// Sample: {"id":"PL-20931","ref":"INT-88213","customerId":"C-4471","warehouse":"BER-2","items":3,"weight":1840,
// "carrier":"DHL-P","createdAt":"2026-12-14T09:31:00Z","updatedAt":"2026-12-14T10:02:17Z",
// "customer":"Jana Novak","shipBy":"2026-12-15T16:00:00Z","status":"late"}
load();
setInterval(load, 60000);
