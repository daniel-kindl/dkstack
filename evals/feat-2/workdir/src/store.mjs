// In-memory item store. Ids are positive integers and never reused.
export function createStore(seed = []) {
  const items = seed.map((item) => ({ ...item }));
  let nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1;

  return {
    all() {
      return items.map((item) => ({ ...item }));
    },
    add(fields) {
      const item = { ...fields, id: nextId++ };
      items.push(item);
      return { ...item };
    },
    remove(id) {
      const index = items.findIndex((item) => item.id === id);
      if (index === -1) return false;
      items.splice(index, 1);
      return true;
    },
  };
}
