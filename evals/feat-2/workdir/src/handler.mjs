// GET /items handler. `query` holds the raw query string values (strings).
export function listItems(store, { query = {} } = {}) {
  let items = store.all();
  if (query.category !== undefined) {
    items = items.filter((item) => item.category === query.category);
  }
  return { status: 200, body: { items } };
}
