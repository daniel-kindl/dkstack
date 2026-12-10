// Nightly export: one JSON line per project, ordered by id.
export function exportProjects(repo) {
  return repo
    .findAll({ includeDeleted: false })
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map((p) =>
      JSON.stringify({
        id: p.id,
        name: p.name,
        owner: p.owner,
        description: p.description,
        tags: p.tags,
        budget: p.budget,
        createdAt: p.createdAt,
      }),
    );
}
