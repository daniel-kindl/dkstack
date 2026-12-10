// Lets callers wait until a condition is true. The owner calls notify() when state changes.
export function createDrainer(isDone) {
  let waiters = [];

  function wait() {
    if (isDone()) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      waiters.push(resolve);
    });
  }

  function notify() {
    if (waiters.length > 0 && isDone()) {
      const ready = waiters;
      waiters = [];
      for (const resolve of ready) {
        resolve();
      }
    }
  }

  return { wait, notify };
}
