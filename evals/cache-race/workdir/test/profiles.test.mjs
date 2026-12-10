import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.mjs';
import { createProfileService } from '../src/profiles.mjs';

const seed = () => ({
  u1: { first: 'Ada', last: 'Lovelace', email: 'ada@example.com', plan: 'free' },
  u2: { first: 'Alan', last: 'Turing', email: 'alan@example.com', plan: 'pro' },
});

test('reads a profile view', async () => {
  const service = createProfileService(createStore(seed()));
  assert.deepEqual(await service.getProfile('u1'), {
    id: 'u1',
    name: 'Ada Lovelace',
    initials: 'AL',
    email: 'ada@example.com',
    plan: 'free',
  });
});

test('update changes what the next read returns', async () => {
  const service = createProfileService(createStore(seed()));
  await service.getProfile('u1');
  await service.updateProfile('u1', { plan: 'pro' });
  assert.equal((await service.getProfile('u1')).plan, 'pro');
});

test('update ignores fields that are not editable', async () => {
  const store = createStore(seed());
  const service = createProfileService(store);
  await service.updateProfile('u2', { id: 'u9', plan: 'free' });
  assert.equal((await service.getProfile('u2')).id, 'u2');
  assert.equal((await service.getProfile('u2')).plan, 'free');
});

test('getMany reads each profile once', async () => {
  const store = createStore(seed());
  const service = createProfileService(store);
  await service.getMany(['u1', 'u2', 'u1', 'u2']);
  assert.equal(store.calls.reads, 2);
});

test('reading an unknown profile fails', async () => {
  const service = createProfileService(createStore(seed()));
  await assert.rejects(() => service.getProfile('nope'), /no profile/);
});
