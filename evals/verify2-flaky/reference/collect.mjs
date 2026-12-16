export async function collect(ids, fetchItem) {
  return Promise.all(ids.map(async id => fetchItem(id)));
}
