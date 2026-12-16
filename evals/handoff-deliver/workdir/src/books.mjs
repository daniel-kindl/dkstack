// Stock status of a book: "in", "low" (3 or fewer) or "out".
export function status(book) {
  if (book.stock === 0) return "out";
  if (book.stock <= 3) return "low";
  return "in";
}

// The books that match a filter: "all", "in", "low" or "out".
export function filterBooks(books, filter) {
  return filter === "all" ? books : books.filter((book) => status(book) === filter);
}
