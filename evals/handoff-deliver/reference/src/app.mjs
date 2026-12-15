import { filterBooks } from "./books.mjs";
import { renderToolbar, renderBookList } from "./render.mjs";

const books = [
  { title: "The Overstory", author: "Richard Powers", stock: 7 },
  { title: "Piranesi", author: "Susanna Clarke", stock: 2 },
  { title: "Small Things Like These", author: "Claire Keegan", stock: 0 },
];

const root = document.getElementById("root");
let filter = "all";

function draw() {
  root.innerHTML = renderToolbar(filter) + renderBookList(filterBooks(books, filter));
}

root.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-filter]");
  if (!chip) return;
  filter = chip.dataset.filter;
  draw();
  root.querySelector(`[data-filter="${filter}"]`).focus();
});

draw();
