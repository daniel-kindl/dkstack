import { ForbiddenError, GoneError, NotFoundError, ValidationError } from '../errors.mjs';

const RESTORE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function checkName(name) {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new ValidationError('name is required');
  }
  if (name.length > 80) {
    throw new ValidationError('name is too long');
  }
}

export function createProjectsService({ repo, clock }) {
  return {
    create(input) {
      checkName(input.name);
      if (!input.owner) throw new ValidationError('owner is required');
      return repo.insert({
        name: input.name.trim(),
        owner: input.owner,
        description: input.description ?? '',
        tags: input.tags ?? [],
        budget: input.budget ?? 0,
        createdAt: clock.now().toISOString(),
      });
    },

    list({ owner } = {}) {
      const rows = owner ? repo.findByOwner(owner, { includeDeleted: false }) : repo.findAll({ includeDeleted: false });
      return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    },

    getById(id) {
      const row = repo.findById(id, { includeDeleted: false });
      if (!row) throw new NotFoundError('project');
      return row;
    },

    update(id, patch) {
      if (!repo.findById(id, { includeDeleted: false })) throw new NotFoundError('project');
      const next = {};
      if (patch.name !== undefined) {
        checkName(patch.name);
        next.name = patch.name.trim();
      }
      for (const key of ['description', 'tags', 'budget']) {
        if (patch[key] !== undefined) next[key] = patch[key];
      }
      return repo.update(id, next);
    },

    remove(id) {
      if (!repo.findById(id, { includeDeleted: false })) throw new NotFoundError('project');
      repo.softDelete(id, clock.now().toISOString());
    },

    restore(id, actor) {
      if (actor?.role !== 'admin') throw new ForbiddenError('admin only');
      const row = repo.findById(id, { includeDeleted: true });
      if (!row || !row.deletedAt) throw new NotFoundError('project');
      const age = clock.now().getTime() - new Date(row.deletedAt).getTime();
      if (age > RESTORE_WINDOW_MS) throw new GoneError('restore window has passed');
      return repo.restore(id);
    },
  };
}
