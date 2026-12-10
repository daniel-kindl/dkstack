// GET /items handler. `query` holds the raw query string values (strings).
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function bad(error) {
  return { status: 400, body: { error } };
}

export function listItems(store, { query = {} } = {}) {
  let limit = DEFAULT_LIMIT;
  if (query.limit !== undefined) {
    if (!/^\d+$/.test(query.limit) || Number(query.limit) < 1) {
      return bad("invalid limit");
    }
    limit = Math.min(Number(query.limit), MAX_LIMIT);
  }
  let after = 0;
  if (query.cursor !== undefined) {
    if (!/^\d+$/.test(query.cursor)) return bad("invalid cursor");
    after = Number(query.cursor);
  }

  let items = store.all();
  if (query.category !== undefined) {
    items = items.filter((item) => item.category === query.category);
  }
  items = items.filter((item) => item.id > after).sort((a, b) => a.id - b.id);

  const page = items.slice(0, limit);
  const next = items.length > limit ? String(page[page.length - 1].id) : null;
  return { status: 200, body: { items: page, next_cursor: next } };
}
