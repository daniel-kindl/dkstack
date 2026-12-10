import { createCache } from './cache.mjs';
import { toView } from './format.mjs';

const EDITABLE = ['first', 'last', 'email', 'plan'];

export function createProfileService(store, cache = createCache((id) => store.read(id))) {
  const updated = new Set();

  async function getProfile(id) {
    if (updated.has(id)) {
      return toView(id, await store.read(id));
    }
    return toView(id, await cache.get(id));
  }

  async function updateProfile(id, changes) {
    const current = await store.read(id);
    const next = { ...current };
    for (const field of EDITABLE) {
      if (field in changes) {
        next[field] = changes[field];
      }
    }
    await store.write(id, next);
    updated.add(id);
    cache.invalidate(id);
    return toView(id, next);
  }

  async function getMany(ids) {
    return Promise.all(ids.map((id) => getProfile(id)));
  }

  return { getProfile, updateProfile, getMany, cache };
}
