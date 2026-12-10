function copy(row) {
  return { ...row, tags: [...row.tags] };
}

export function createProjectsRepo(seed = []) {
  const rows = new Map();
  let seq = 0;
  for (const item of seed) {
    rows.set(item.id, copy(item));
    const n = Number(String(item.id).replace(/^p/, ''));
    if (Number.isFinite(n) && n > seq) seq = n;
  }

  return {
    insert(data) {
      seq += 1;
      const row = copy({ tags: [], description: '', budget: 0, ...data, id: `p${seq}` });
      rows.set(row.id, row);
      return copy(row);
    },

    put(data) {
      const row = copy({ tags: [], description: '', budget: 0, ...data });
      rows.set(row.id, row);
      return copy(row);
    },

    findAll() {
      return [...rows.values()].map(copy);
    },

    findById(id) {
      const row = rows.get(id);
      return row ? copy(row) : null;
    },

    findByOwner(owner) {
      return [...rows.values()].filter((r) => r.owner === owner).map(copy);
    },

    count() {
      return rows.size;
    },

    update(id, patch) {
      const row = rows.get(id);
      if (!row) return null;
      Object.assign(row, patch, { id: row.id });
      if (patch.tags) row.tags = [...patch.tags];
      return copy(row);
    },

    remove(id) {
      return rows.delete(id);
    },
  };
}
