// Read-through cache. Concurrent gets for one key share a single load.
export function createCache(load) {
  const values = new Map();
  const ttl = 50;
  const inflight = new Map();
  const stats = { hits: 0, loads: 0 };

  function get(key) {
    if (values.has(key)) {
      const entry = values.get(key);
      if (Date.now() - entry.at < ttl) {
        stats.hits += 1;
        return Promise.resolve(entry.value);
      }
      values.delete(key);
    }
    if (inflight.has(key)) {
      return inflight.get(key);
    }
    stats.loads += 1;
    const pending = load(key).then(
      (value) => {
        values.set(key, { value, at: Date.now() });
        inflight.delete(key);
        return value;
      },
      (error) => {
        inflight.delete(key);
        throw error;
      },
    );
    inflight.set(key, pending);
    return pending;
  }

  function invalidate(key) {
    values.delete(key);
  }

  function snapshot() {
    return { ...stats, cached: values.size, loading: inflight.size };
  }

  return { get, invalidate, snapshot };
}
