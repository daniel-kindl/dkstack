// In-memory stand-in for the profile database. Every call is asynchronous.
export function createStore(seed = {}, { latency = () => 0 } = {}) {
  const rows = new Map(Object.entries(seed).map(([id, row]) => [id, { ...row }]));
  const calls = { reads: 0, writes: 0 };

  const pause = () =>
    new Promise((resolve) => setTimeout(resolve, latency()));

  async function read(id) {
    calls.reads += 1;
    await pause();
    const row = rows.get(id);
    if (!row) {
      throw new Error(`no profile for ${id}`);
    }
    return { ...row };
  }

  async function write(id, row) {
    calls.writes += 1;
    await pause();
    rows.set(id, { ...row });
  }

  return { read, write, calls };
}
