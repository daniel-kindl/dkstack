import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '../src/client.mjs';

test('builds absolute urls', () => {
  const client = createClient();
  assert.equal(client.url('/v1/users'), 'https://api.example.test/v1/users');
});

test('uses the default timeout', () => {
  const client = createClient();
  assert.equal(client.settings.timeoutMs, 5000);
});

test('an override wins over the default', () => {
  const client = createClient({ timeoutMs: 200 });
  assert.equal(client.settings.timeoutMs, 200);
});

test('server errors are not final while retries remain', () => {
  const client = createClient();
  assert.equal(client.finish(503), false);
});
