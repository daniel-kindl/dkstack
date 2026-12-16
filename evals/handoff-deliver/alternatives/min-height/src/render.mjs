// The toolbar above the book list.
const FILTERS = [["all", "All"], ["in", "In stock"], ["low", "Low stock"], ["out", "Sold out"]];

export function renderToolbar(selected = "all") {
  return `<div class="toolbar">
  <input class="search" type="search" placeholder="Search books" aria-label="Search books">
  <div class="chips" role="group" aria-label="Filter by stock">${FILTERS.map(
    ([value, label]) => `<button type="button" class="chip" data-filter="${value}" aria-pressed="${value === selected}">${label}</button>`,
  ).join("")}</div>
</div>`;
}

// The list of books.
export function renderBookList(books) {
  return `<ul class="book-list">${books
    .map((b) => `<li class="book"><span>${b.title}</span><span class="book-author">${b.author}</span><span>${b.stock}</span></li>`)
    .join("")}</ul>`;
}
