import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';

const seed = [
  { id: 'p1', name: 'Website redesign', owner: 'ana', description: 'New landing pages', tags: ['web'], budget: 5000, createdAt: '2026-01-05T09:00:00.000Z' },
  { id: 'p2', name: 'Mobile app', owner: 'ben', description: 'iOS and Android', tags: ['mobile'], budget: 12000, createdAt: '2026-01-10T09:00:00.000Z' },
  { id: 'p3', name: 'Data migration', owner: 'ana', description: 'Move to the new database', tags: ['data'], budget: 800, createdAt: '2026-02-01T09:00:00.000Z' },
];

function makeApp() {
  const clock = { now: () => new Date('2026-03-01T10:00:00.000Z') };
  return createApp({ clock, projects: seed });
}

test('list returns all projects in creation order', () => {
  const app = makeApp();
  const res = app.handle({ method: 'GET', path: '/projects' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.projects.map((p) => p.id), ['p1', 'p2', 'p3']);
});

test('list can be filtered by owner', () => {
  const app = makeApp();
  const res = app.handle({ method: 'GET', path: '/projects', query: { owner: 'ana' } });
  assert.deepEqual(res.body.projects.map((p) => p.id), ['p1', 'p3']);
});

test('a deleted project is not in the list', () => {
  const app = makeApp();
  const del = app.handle({ method: 'DELETE', path: '/projects/p2' });
  assert.equal(del.status, 204);
  const res = app.handle({ method: 'GET', path: '/projects' });
  assert.deepEqual(res.body.projects.map((p) => p.id), ['p1', 'p3']);
});

test('create stores the creation time from the clock', () => {
  const app = makeApp();
  const res = app.handle({ method: 'POST', path: '/projects', body: { name: 'Audit', owner: 'cy' } });
  assert.equal(res.status, 201);
  assert.equal(res.body.project.createdAt, '2026-03-01T10:00:00.000Z');
});
