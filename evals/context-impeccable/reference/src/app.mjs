import { renderReceipt } from "./receipt.mjs";

const order = {
  number: 1042,
  taxRate: 0.08,
  items: [
    { name: "Flat white", qty: 2, cents: 420 },
    { name: "Almond croissant", qty: 1, cents: 380 },
  ],
};

const app = document.querySelector("#app");
app.innerHTML = renderReceipt(order);
app.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "print") window.print();
  // The PDF service does not exist yet. The backend team connects it.
  if (action === "download-pdf") console.info("Download PDF is not connected yet.");
});
