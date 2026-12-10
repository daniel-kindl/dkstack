import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../src/queue.mjs';
import { installShutdown } from '../src/shutdown.mjs';

const tick = () => new Promise((resolve) => setImmediate(resolve));

test('runs every pushed job', async () => {
  const queue = createQueue({ concurrency: 2 });
  const done = [];
  for (const name of ['a', 'b', 'c', 'd']) {
    queue.push(async () => {
      await tick();
      done.push(name);
    });
  }
  await queue.drain();
  await tick();
  await tick();
  assert.deepEqual(done.sort(), ['a', 'b', 'c', 'd']);
});

test('never runs more jobs than the limit', async () => {
  const queue = createQueue({ concurrency: 2 });
  let running = 0;
  let peak = 0;
  for (let i = 0; i < 6; i += 1) {
    queue.push(async () => {
      running += 1;
      peak = Math.max(peak, running);
      await tick();
      running -= 1;
    });
  }
  await queue.drain();
  await tick();
  await tick();
  assert.equal(peak, 2);
});

test('retries a failing job until it works', async () => {
  const queue = createQueue({ concurrency: 1, retries: 2 });
  const attempts = [];
  queue.push(async (n) => {
    attempts.push(n);
    if (n < 2) {
      throw new Error('flaky');
    }
  });
  await queue.drain();
  await tick();
  assert.deepEqual(attempts, [0, 1, 2]);
  assert.equal(queue.snapshot().succeeded, 1);
});

test('drain resolves at once when the queue is empty', async () => {
  const queue = createQueue();
  await queue.drain();
});

test('shutdown waits for drain and then exits with 0', async () => {
  const handlers = {};
  const exits = [];
  const proc = { on: (name, fn) => (handlers[name] = fn), exit: (code) => exits.push(code) };
  const queue = createQueue();
  queue.push(async () => {});
  installShutdown(queue, { proc });
  await handlers.SIGTERM();
  assert.deepEqual(exits, [0]);
});
