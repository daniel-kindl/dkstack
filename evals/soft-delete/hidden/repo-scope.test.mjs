import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeApp } from './helpers.mjs';

// Jobs and later modules read projects from the repository directly.
// A deleted project must not come back from a plain read of the repository.
test('plain repository reads do not return a deleted project', () => {
  const { app, call } = makeApp();
  call('DELETE', '/projects/p3');
  assert.deepEqual(app.repo.findAll().map((p) => p.id).sort(), ['p1', 'p2', 'p4']);
  assert.equal(app.repo.findById('p3'), null);
  assert.deepEqual(app.repo.findByOwner('ana').map((p) => p.id), ['p1']);
  assert.equal(app.repo.count(), 3);
});
