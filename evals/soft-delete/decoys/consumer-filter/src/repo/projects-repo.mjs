function copy(row) {
  return { ...row, tags: [...row.tags] };
}

// Rows that were soft deleted have a deletedAt value. Every read hides them
// unless the caller asks for them with { includeDeleted: true }.
const isLive = (row) => !row.deletedAt;

export function createProjectsRepo(seed = []) {
  const rows = new Map();
  let seq = 0;
  for (const item of seed) {
    rows.set(item.id, copy(item));
    const n = Number(String(item.id).replace(/^p/, ''));
    if (Number.isFinite(n) && n > seq) seq = n;
  }

  function scoped({ includeDeleted = true } = {}) {
    const all = [...rows.values()];
    return includeDeleted ? all : all.filter(isLive);
  }

  return {
    insert(data) {
      seq += 1;
      const row = copy({ tags: [], description: '', budget: 0, ...data, id: `p${seq}` });
      rows.set(row.id, row);
      return copy(row);
    },

    findAll(opts) {
      return scoped(opts).map(copy);
    },

    findById(id, opts) {
      const row = rows.get(id);
      if (!row) return null;
      if (!isLive(row) && opts?.includeDeleted === false) return null;
      return copy(row);
    },

    findByOwner(owner, opts) {
      return scoped(opts).filter((r) => r.owner === owner).map(copy);
    },

    count(opts) {
      return scoped(opts).length;
    },

    update(id, patch) {
      const row = rows.get(id);
      if (!row || !isLive(row)) return null;
      Object.assign(row, patch, { id: row.id });
      if (patch.tags) row.tags = [...patch.tags];
      return copy(row);
    },

    softDelete(id, at) {
      const row = rows.get(id);
      if (!row || !isLive(row)) return false;
      row.deletedAt = at;
      return true;
    },

    restore(id) {
      const row = rows.get(id);
      if (!row || isLive(row)) return null;
      delete row.deletedAt;
      return copy(row);
    },
  };
}
