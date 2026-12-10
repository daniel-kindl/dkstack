export function projectStats(repo) {
  const byOwner = {};
  for (const p of repo.findAll({ includeDeleted: false })) {
    byOwner[p.owner] = (byOwner[p.owner] ?? 0) + 1;
  }
  return { total: repo.count({ includeDeleted: false }), byOwner };
}
