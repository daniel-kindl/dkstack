import { executeJob } from './runner.mjs';
import { createDrainer } from './drainer.mjs';

export function createQueue({ concurrency = 2, retries = 0, onError = () => {} } = {}) {
  const pending = [];
  let active = 0;
  let nextId = 1;
  const stats = { started: 0, succeeded: 0, failed: 0 };
  const drainer = createDrainer(() => pending.length === 0 && active === 0);

  function pump() {
    while (active < concurrency && pending.length > 0) {
      const job = pending.shift();
      active += 1;
      stats.started += 1;
      executeJob(job, retries).then(
        () => {
          stats.succeeded += 1;
          settle();
        },
        (error) => {
          stats.failed += 1;
          onError(error, job);
          settle();
        },
      );
    }
    drainer.notify();
  }

  function settle() {
    active -= 1;
    pump();
  }

  function push(fn, { id = `job-${nextId++}` } = {}) {
    pending.push({ id, fn });
    pump();
    return id;
  }

  function drain() {
    return drainer.wait();
  }

  function snapshot() {
    return { pending: pending.length, active, ...stats };
  }

  return { push, drain, snapshot };
}
