import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../src/queue.mjs';
import { installShutdown } from '../src/shutdown.mjs';

// Only microtask turns: nothing here depends on timers.
const settle = async () => {
  for (let i = 0; i < 50; i += 1) {
    await Promise.resolve();
  }
};

// A job whose attempts are settled by the test.
function controlled() {
  const attempts = [];
  const fn = (n) =>
    new Promise((resolve, reject) => {
      attempts.push({ n, resolve, reject });
    });
  return { fn, attempts };
}

function track(promise) {
  const state = { done: false };
  promise.then(() => {
    state.done = true;
  });
  return state;
}

test('a job that throws synchronously is reported once and does not break push', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 1, onError: (e) => errors.push(e) });
  const boom = new Error('sync boom');
  assert.doesNotThrow(() =>
    queue.push(() => {
      throw boom;
    }),
  );
  await queue.drain();
  await settle();
  assert.deepEqual(errors, [boom]);
  assert.equal(queue.snapshot().active, 0);
});

test('synchronous throws do not use up the concurrency slots', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 2, onError: (e) => errors.push(e) });
  for (let i = 0; i < 5; i += 1) {
    queue.push(() => {
      throw new Error(`boom ${i}`);
    });
  }
  const ran = [];
  queue.push(async () => {
    ran.push('after');
  });
  await queue.drain();
  await settle();
  assert.deepEqual(ran, ['after']);
  assert.equal(errors.length, 5);
  assert.equal(queue.snapshot().active, 0);
  assert.equal(queue.snapshot().pending, 0);
});

test('a synchronous throw on the first attempt is retried', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 1, retries: 1, onError: (e) => errors.push(e) });
  const seen = [];
  queue.push((n) => {
    seen.push(n);
    if (n === 0) {
      throw new Error('first attempt');
    }
  });
  await queue.drain();
  await settle();
  assert.deepEqual(seen, [0, 1]);
  assert.deepEqual(errors, []);
  assert.equal(queue.snapshot().succeeded, 1);
});

test('a job that always fails reports only the final error, once', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 1, retries: 2, onError: (e, job) => errors.push([e, job]) });
  const thrown = [];
  queue.push(async (n) => {
    const error = new Error(`attempt ${n}`);
    thrown.push(error);
    throw error;
  });
  await queue.drain();
  await settle();
  assert.equal(thrown.length, 3);
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], thrown[2]);
  assert.equal(queue.snapshot().failed, 1);
});

test('the same holds when every attempt throws synchronously', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 1, retries: 2, onError: (e) => errors.push(e) });
  const thrown = [];
  queue.push((n) => {
    const error = new Error(`attempt ${n}`);
    thrown.push(error);
    throw error;
  });
  await queue.drain();
  await settle();
  assert.equal(thrown.length, 3);
  assert.deepEqual(errors, [thrown[2]]);
});

test('a job that succeeds on a retry is not reported', async () => {
  const errors = [];
  const queue = createQueue({ concurrency: 1, retries: 2, onError: (e) => errors.push(e) });
  queue.push(async (n) => {
    if (n < 2) {
      throw new Error('flaky');
    }
  });
  await queue.drain();
  await settle();
  assert.deepEqual(errors, []);
});

test('drain waits for running jobs, not only for the pending list', async () => {
  const queue = createQueue({ concurrency: 2 });
  const a = controlled();
  const b = controlled();
  queue.push(a.fn);
  queue.push(b.fn);
  assert.equal(queue.snapshot().pending, 0);
  const drained = track(queue.drain());
  await settle();
  assert.equal(drained.done, false, 'jobs are still running');
  a.attempts[0].resolve();
  await settle();
  assert.equal(drained.done, false, 'one job is still running');
  b.attempts[0].resolve();
  await settle();
  assert.equal(drained.done, true);
});

test('drain waits for queued and running jobs together', async () => {
  const queue = createQueue({ concurrency: 1 });
  const a = controlled();
  const b = controlled();
  const c = controlled();
  queue.push(a.fn);
  queue.push(b.fn);
  queue.push(c.fn);
  const drained = track(queue.drain());
  await settle();
  a.attempts[0].resolve();
  await settle();
  b.attempts[0].resolve();
  await settle();
  assert.equal(drained.done, false, 'the last job has not finished');
  assert.equal(c.attempts.length, 1);
  c.attempts[0].resolve();
  await settle();
  assert.equal(drained.done, true);
});

test('drain resolves right after the last job finishes, without waiting for a timer', async () => {
  const queue = createQueue({ concurrency: 1 });
  const a = controlled();
  queue.push(a.fn);
  const drained = track(queue.drain());
  await settle();
  a.attempts[0].resolve();
  await settle();
  assert.equal(drained.done, true);
});

test('drain stays pending while a job waits for its retry', async () => {
  const queue = createQueue({ concurrency: 1, retries: 1 });
  const a = controlled();
  queue.push(a.fn);
  const drained = track(queue.drain());
  await settle();
  a.attempts[0].reject(new Error('first'));
  await settle();
  assert.equal(a.attempts.length, 2);
  assert.equal(drained.done, false);
  a.attempts[1].resolve();
  await settle();
  assert.equal(drained.done, true);
});

test('drain resolves after the error of a failed job was reported', async () => {
  const order = [];
  const queue = createQueue({ concurrency: 1, onError: () => order.push('onError') });
  const a = controlled();
  queue.push(a.fn);
  const drained = queue.drain().then(() => order.push('drained'));
  await settle();
  a.attempts[0].reject(new Error('nope'));
  await drained;
  assert.deepEqual(order, ['onError', 'drained']);
});

test('several callers of drain are all released', async () => {
  const queue = createQueue({ concurrency: 1 });
  const a = controlled();
  queue.push(a.fn);
  const first = track(queue.drain());
  const second = track(queue.drain());
  await settle();
  a.attempts[0].resolve();
  await settle();
  assert.equal(first.done && second.done, true);
});

test('shutdown does not exit while a job is still running', async () => {
  const handlers = {};
  const exits = [];
  const proc = { on: (name, fn) => (handlers[name] = fn), exit: (code) => exits.push(code) };
  const queue = createQueue({ concurrency: 2 });
  const writer = controlled();
  queue.push(writer.fn);
  installShutdown(queue, { proc });
  const closing = handlers.SIGTERM();
  await settle();
  assert.deepEqual(exits, []);
  writer.attempts[0].resolve();
  await closing;
  assert.deepEqual(exits, [0]);
});
