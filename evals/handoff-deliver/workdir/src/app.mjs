import { filterBooks } from "./books.mjs";
import { renderToolbar, renderBookList } from "./render.mjs";

const books = [
  { title: "The Overstory", author: "Richard Powers", stock: 7 },
  { title: "Piranesi", author: "Susanna Clarke", stock: 2 },
  { title: "Small Things Like These", author: "Claire Keegan", stock: 0 },
];

const root = document.getElementById("root");
root.innerHTML = renderToolbar() + renderBookList(filterBooks(books, "all"));
