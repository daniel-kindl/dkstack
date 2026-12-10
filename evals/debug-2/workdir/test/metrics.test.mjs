import { test } from 'node:test';
import assert from 'node:assert/strict';
import { record, snapshot } from '../src/metrics.mjs';

test('counts statuses', () => {
  record(200);
  record(200);
  record(404);
  assert.deepEqual(snapshot(), { 200: 2, 404: 1 });
});
