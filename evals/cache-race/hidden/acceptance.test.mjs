import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCache } from '../src/cache.mjs';
import { createProfileService } from '../src/profiles.mjs';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// A loader whose every call can be settled by the test, in any order.
function controlledLoader() {
  const calls = [];
  const load = (key) => {
    const call = { key, ...deferred() };
    calls.push(call);
    return call.promise;
  };
  return { load, calls };
}

const settle = async () => {
  for (let i = 0; i < 20; i += 1) {
    await Promise.resolve();
  }
};

test('a load that started before invalidate does not overwrite a newer value', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const first = cache.get('u1');
  cache.invalidate('u1');
  const second = cache.get('u1');
  await settle();
  assert.equal(calls.length, 2, 'a get after invalidate must start a new load');

  await settle();
  calls[1].resolve('fresh');
  assert.equal(await second, 'fresh');
  await settle();
  calls[0].resolve('stale');
  await first;
  await settle();

  assert.equal(await cache.get('u1'), 'fresh');
});

test('a stale load that finishes first is not cached', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const first = cache.get('u1');
  cache.invalidate('u1');
  await settle();
  calls[0].resolve('stale');
  await first;
  await settle();

  const next = cache.get('u1');
  await settle();
  calls[calls.length - 1].resolve('fresh');
  assert.equal(await next, 'fresh');
  assert.equal(await cache.get('u1'), 'fresh');
});

test('invalidating one key leaves other keys alone', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const a = cache.get('a');
  const b = cache.get('b');
  cache.invalidate('a');
  await settle();
  calls[1].resolve('b1');
  assert.equal(await b, 'b1');
  await settle();
  calls[0].resolve('a1');
  await a;
  await settle();

  assert.equal(await cache.get('b'), 'b1');
  await settle();
  assert.equal(calls.length, 2);
});

test('a rejected load is not cached', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const failing = cache.get('u1');
  await settle();
  calls[0].reject(new Error('store timeout'));
  await assert.rejects(failing, /store timeout/);
  await settle();

  const retry = cache.get('u1');
  await settle();
  assert.equal(calls.length, 2, 'the next get must try the load again');
  await settle();
  calls[1].resolve('ok');
  assert.equal(await retry, 'ok');
  assert.equal(await cache.get('u1'), 'ok');
  await settle();
  assert.equal(calls.length, 2);
});

test('concurrent callers of a failing load all see the failure once', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const a = cache.get('u1');
  const b = cache.get('u1');
  await settle();
  assert.equal(calls.length, 1);
  await settle();
  calls[0].reject(new Error('store timeout'));
  const results = await Promise.allSettled([a, b]);
  assert.deepEqual(results.map((r) => r.status), ['rejected', 'rejected']);
});

test('a stale load that fails does not disturb the newer load', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const first = cache.get('u1');
  const firstOutcome = first.then(() => 'ok', () => 'failed');
  cache.invalidate('u1');
  const second = cache.get('u1');
  await settle();
  calls[0].reject(new Error('store timeout'));
  assert.equal(await firstOutcome, 'failed');
  await settle();

  const third = cache.get('u1');
  await settle();
  assert.equal(calls.length, 2, 'the newer load is still shared');
  await settle();
  calls[1].resolve('fresh');
  assert.equal(await second, 'fresh');
  assert.equal(await third, 'fresh');
  assert.equal(await cache.get('u1'), 'fresh');
  await settle();
  assert.equal(calls.length, 2);
});

test('concurrent gets share one load and the result is cached', async () => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);

  const a = cache.get('u1');
  const b = cache.get('u1');
  await settle();
  assert.equal(calls.length, 1);
  await settle();
  calls[0].resolve('v1');
  assert.deepEqual(await Promise.all([a, b]), ['v1', 'v1']);
  assert.equal(await cache.get('u1'), 'v1');
  await settle();
  assert.equal(calls.length, 1);
});

test('a cached value is still served after a long time', async (t) => {
  const { load, calls } = controlledLoader();
  const cache = createCache(load);
  const realNow = Date.now;
  t.after(() => {
    Date.now = realNow;
  });

  const first = cache.get('u1');
  await settle();
  calls[0].resolve('v1');
  await first;
  Date.now = () => realNow() + 24 * 60 * 60 * 1000;
  assert.equal(await cache.get('u1'), 'v1');
  await settle();
  assert.equal(calls.length, 1);
});

test('profile service: update during a slow read does not leave the old profile cached', async () => {
  const reads = [];
  let row = { first: 'Ada', last: 'Lovelace', email: 'a@x.test', plan: 'free' };
  const store = {
    calls: { reads: 0, writes: 0 },
    read(id) {
      const call = { id, snapshot: { ...row }, ...deferred() };
      reads.push(call);
      return call.promise;
    },
    async write(id, next) {
      row = { ...next };
    },
  };
  const service = createProfileService(store);

  const slowRead = service.getProfile('u1');
  await settle();
  assert.equal(reads.length, 1);
  // The update reads the current row, writes, then invalidates.
  const update = service.updateProfile('u1', { plan: 'pro' });
  await settle();
  assert.equal(reads.length, 2);
  await settle();
  reads[1].resolve(reads[1].snapshot);
  await update;
  // The read that started before the write finishes after it, with the old row.
  await settle();
  reads[0].resolve(reads[0].snapshot);
  await slowRead;
  await settle();

  const afterwards = service.getProfile('u1');
  await settle();
  if (reads.length > 2) {
    reads[reads.length - 1].resolve({ ...row });
  }
  assert.equal((await afterwards).plan, 'pro');
  assert.equal((await service.getProfile('u1')).plan, 'pro');
});
