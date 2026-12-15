// The toolbar above the book list.
export function renderToolbar() {
  return `<div class="toolbar">
  <input class="search" type="search" placeholder="Search books" aria-label="Search books">
</div>`;
}

// The list of books.
export function renderBookList(books) {
  return `<ul class="book-list">${books
    .map((b) => `<li class="book"><span>${b.title}</span><span class="book-author">${b.author}</span><span>${b.stock}</span></li>`)
    .join("")}</ul>`;
}
