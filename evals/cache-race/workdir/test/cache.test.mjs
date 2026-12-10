import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCache } from '../src/cache.mjs';

test('second get is served from the cache', async () => {
  let loads = 0;
  const cache = createCache(async (key) => {
    loads += 1;
    return `value:${key}`;
  });
  assert.equal(await cache.get('a'), 'value:a');
  assert.equal(await cache.get('a'), 'value:a');
  assert.equal(loads, 1);
});

test('concurrent gets share one load', async () => {
  let loads = 0;
  const cache = createCache(async (key) => {
    loads += 1;
    return key.toUpperCase();
  });
  const results = await Promise.all([cache.get('a'), cache.get('a'), cache.get('a')]);
  assert.deepEqual(results, ['A', 'A', 'A']);
  assert.equal(loads, 1);
});

test('invalidate makes the next get load again', async () => {
  let version = 1;
  const cache = createCache(async () => version);
  assert.equal(await cache.get('k'), 1);
  version = 2;
  cache.invalidate('k');
  assert.equal(await cache.get('k'), 2);
});

test('keys are independent', async () => {
  const cache = createCache(async (key) => key);
  assert.deepEqual(await Promise.all([cache.get('x'), cache.get('y')]), ['x', 'y']);
  assert.equal(cache.snapshot().cached, 2);
});
