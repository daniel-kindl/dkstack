function tokens(p) {
  return [p.name, p.description, ...p.tags].join(' ').toLowerCase();
}

export function createSearchIndex(repo) {
  return {
    search(q) {
      const needle = String(q).trim().toLowerCase();
      if (needle === '') return [];
      return repo
        .findAll({ includeDeleted: false })
        .filter((p) => tokens(p).includes(needle))
        .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
        .map((p) => ({ id: p.id, name: p.name }));
    },
  };
}
