import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocateMoney } from '../src/allocate.mjs';
test('allocateMoney is exact for the largest amounts', () => {
  assert.deepEqual(allocateMoney('9007199254740.991', [1], 'KWD'), ['9007199254740.991']);
  assert.deepEqual(allocateMoney('-90071992547409.91', [1, 1], 'USD'), ['-45035996273704.96', '-45035996273704.95']);
  assert.deepEqual(allocateMoney('9007199254740991', [1, 2], 'JPY'), ['3002399751580330', '6004799503160661']);
});
