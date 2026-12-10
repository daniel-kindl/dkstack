// Read-through cache. Concurrent gets for one key share a single load.
export function createCache(load) {
  const values = new Map();
  const inflight = new Map();
  const generations = new Map();
  const stats = { hits: 0, loads: 0 };

  const generationOf = (key) => generations.get(key) ?? 0;

  function get(key) {
    if (values.has(key)) {
      stats.hits += 1;
      return Promise.resolve(values.get(key));
    }
    if (inflight.has(key)) {
      return inflight.get(key);
    }
    stats.loads += 1;
    const startedAt = generationOf(key);
    const pending = load(key).then(
      (value) => {
        if (generationOf(key) === startedAt) {
          values.set(key, value);
        }
        if (inflight.get(key) === pending) {
          inflight.delete(key);
        }
        return value;
      },
      (error) => {
        if (inflight.get(key) === pending) {
          inflight.delete(key);
        }
        throw error;
      },
    );
    inflight.set(key, pending);
    return pending;
  }

  function invalidate(key) {
    generations.set(key, generationOf(key) + 1);
    values.delete(key);
    inflight.delete(key);
  }

  function snapshot() {
    return { ...stats, cached: values.size, loading: inflight.size };
  }

  return { get, invalidate, snapshot };
}
