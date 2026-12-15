import { load, save, addInvoice, removeInvoice } from "./store.mjs";
import { renderInvoiceForm, renderInvoiceList } from "./render.mjs";

const main = document.querySelector(".app-main");
let invoices = load(localStorage);

function draw() {
  main.innerHTML = renderInvoiceForm() + renderInvoiceList(invoices);
}

main.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  invoices = addInvoice(invoices, data);
  save(localStorage, invoices);
  draw();
});

main.addEventListener("click", (event) => {
  if (event.target.dataset.action === "create") {
    main.querySelector("#client").focus();
    return;
  }
  const row = event.target.closest(".invoice-row");
  if (row && event.target.dataset.action === "delete") {
    invoices = removeInvoice(invoices, Number(row.dataset.id));
    save(localStorage, invoices);
    draw();
  }
});

draw();
