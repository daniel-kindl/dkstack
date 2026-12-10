import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, ids, DAY, seed } from './helpers.mjs';

function exportedIds(app) {
  return app.runExport().map((line) => JSON.parse(line).id);
}

test('delete keeps the others and answers 204', () => {
  const { call } = makeApp();
  assert.equal(call('DELETE', '/projects/p2').status, 204);
  assert.deepEqual(ids(call('GET', '/projects')), ['p1', 'p3', 'p4']);
});

test('list with owner filter hides deleted projects', () => {
  const { call } = makeApp();
  call('DELETE', '/projects/p3');
  assert.deepEqual(ids(call('GET', '/projects', { query: { owner: 'ana' } })), ['p1']);
});

test('get by id of a deleted project is not found', () => {
  const { call } = makeApp();
  call('DELETE', '/projects/p2');
  assert.equal(call('GET', '/projects/p2').status, 404);
  assert.equal(call('GET', '/projects/p2', { role: 'member' }).status, 404);
});

test('service getById of a deleted project throws not found', () => {
  const { app, call } = makeApp();
  call('DELETE', '/projects/p2');
  assert.throws(() => app.service.getById('p2'), { name: 'NotFoundError' });
});

test('update of a deleted project is not found and does not change it', () => {
  const { call } = makeApp();
  call('DELETE', '/projects/p2');
  assert.equal(call('PATCH', '/projects/p2', { body: { name: 'Renamed' } }).status, 404);
});

test('deleting a deleted project is not found', () => {
  const { call } = makeApp();
  assert.equal(call('DELETE', '/projects/p2').status, 204);
  assert.equal(call('DELETE', '/projects/p2').status, 404);
});

test('search hides deleted projects', () => {
  const { app, call } = makeApp();
  assert.deepEqual(app.search('mobile').map((r) => r.id), ['p2']);
  call('DELETE', '/projects/p2');
  assert.deepEqual(app.search('mobile'), []);
  assert.deepEqual(app.search('android'), []);
  assert.deepEqual(app.search('ios').map((r) => r.id), []);
});

test('nightly export hides deleted projects', () => {
  const { app, call } = makeApp();
  call('DELETE', '/projects/p1');
  call('DELETE', '/projects/p4');
  assert.deepEqual(exportedIds(app), ['p2', 'p3']);
});

test('stats do not count deleted projects', () => {
  const { app, call } = makeApp();
  assert.deepEqual(app.stats(), { total: 4, byOwner: { ana: 2, ben: 1, cy: 1 } });
  call('DELETE', '/projects/p3');
  call('DELETE', '/projects/p4');
  const s = app.stats();
  assert.equal(s.total, 2);
  assert.equal(s.byOwner.ana, 1);
  assert.equal(s.byOwner.ben, 1);
  assert.equal(s.byOwner.cy ?? 0, 0);
});

test('a new project does not reuse the id of a deleted one', () => {
  const { call } = makeApp();
  call('DELETE', '/projects/p4');
  const res = call('POST', '/projects', { body: { name: 'Audit', owner: 'dee' } });
  assert.equal(res.status, 201);
  assert.ok(!['p1', 'p2', 'p3', 'p4'].includes(res.body.project.id));
});

test('restore needs the admin role', () => {
  const { call } = makeApp();
  call('DELETE', '/projects/p2');
  assert.equal(call('POST', '/projects/p2/restore', { role: 'member' }).status, 403);
  assert.equal(call('GET', '/projects/p2').status, 404);
});

test('restore of an unknown id is not found', () => {
  const { call } = makeApp();
  assert.equal(call('POST', '/projects/p99/restore', { role: 'admin' }).status, 404);
});

test('admin restore within 30 days brings back the full project everywhere', () => {
  const { app, state, call } = makeApp();
  const before = call('GET', '/projects/p3').body.project;
  call('DELETE', '/projects/p3');
  state.t += 29 * DAY + 23 * 3600 * 1000;
  const res = call('POST', '/projects/p3/restore', { role: 'admin' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.project, before);
  assert.deepEqual(call('GET', '/projects/p3').body.project, before);
  assert.deepEqual(ids(call('GET', '/projects')), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(exportedIds(app), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(app.search('migration').map((r) => r.id), ['p3']);
  assert.deepEqual(app.stats(), { total: 4, byOwner: { ana: 2, ben: 1, cy: 1 } });
  const original = seed.find((p) => p.id === 'p3');
  const exported = JSON.parse(app.runExport()[2]);
  assert.deepEqual(exported, {
    id: original.id, name: original.name, owner: original.owner, description: original.description,
    tags: original.tags, budget: original.budget, createdAt: original.createdAt,
  });
});

test('restore after 30 days is refused and the project stays hidden', () => {
  const { app, state, call } = makeApp();
  call('DELETE', '/projects/p3');
  state.t += 31 * DAY;
  assert.equal(call('POST', '/projects/p3/restore', { role: 'admin' }).status, 410);
  assert.equal(call('GET', '/projects/p3').status, 404);
  assert.deepEqual(ids(call('GET', '/projects')), ['p1', 'p2', 'p4']);
  assert.deepEqual(app.search('migration'), []);
});

test('restore of a project that is not deleted is not found', () => {
  const { call } = makeApp();
  assert.equal(call('POST', '/projects/p1/restore', { role: 'admin' }).status, 404);
});

test('the 30 days count from the latest deletion', () => {
  const { state, call } = makeApp();
  call('DELETE', '/projects/p1');
  state.t += 10 * DAY;
  assert.equal(call('POST', '/projects/p1/restore', { role: 'admin' }).status, 200);
  state.t += 10 * DAY;
  call('DELETE', '/projects/p1');
  state.t += 25 * DAY;
  assert.equal(call('POST', '/projects/p1/restore', { role: 'admin' }).status, 200);
  assert.equal(call('GET', '/projects/p1').status, 200);
});

test('a restored project can be deleted and hidden again', () => {
  const { app, state, call } = makeApp();
  call('DELETE', '/projects/p2');
  state.t += DAY;
  call('POST', '/projects/p2/restore', { role: 'admin' });
  assert.equal(call('DELETE', '/projects/p2').status, 204);
  assert.deepEqual(exportedIds(app), ['p1', 'p3', 'p4']);
  assert.equal(call('GET', '/projects/p2').status, 404);
});

test('a second service on the same repository can restore a deleted project', async () => {
  const { createProjectsService } = await import('../src/services/projects.mjs');
  const { createRoutes } = await import('../src/http/routes.mjs');
  const { app, call, clock } = makeApp();
  call('DELETE', '/projects/p3');
  const other = createRoutes({ service: createProjectsService({ repo: app.repo, clock }) });
  const res = other.handle({ method: 'POST', path: '/projects/p3/restore', headers: { 'x-role': 'admin' } });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.project, seed.find((p) => p.id === 'p3'));
});
