export async function collect(ids, fetchItem) {
  const items = [];
  await Promise.all(ids.map(async (id) => {
    items.push(await fetchItem(id));
  }));
  return items.sort();
}
