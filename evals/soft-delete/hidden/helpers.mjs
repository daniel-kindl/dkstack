import { createApp } from '../src/app.mjs';

export const DAY = 24 * 60 * 60 * 1000;
export const T0 = Date.parse('2026-03-01T10:00:00.000Z');

export const seed = [
  { id: 'p1', name: 'Website redesign', owner: 'ana', description: 'New landing pages', tags: ['web', 'design'], budget: 5000, createdAt: '2026-01-05T09:00:00.000Z' },
  { id: 'p2', name: 'Mobile app', owner: 'ben', description: 'iOS and Android clients', tags: ['mobile'], budget: 12000, createdAt: '2026-01-10T09:00:00.000Z' },
  { id: 'p3', name: 'Data migration', owner: 'ana', description: 'Move to the new database', tags: ['data', 'infra'], budget: 800, createdAt: '2026-02-01T09:00:00.000Z' },
  { id: 'p4', name: 'Billing cleanup', owner: 'cy', description: 'Remove old invoices code', tags: ['finance'], budget: 300, createdAt: '2026-02-15T09:00:00.000Z' },
];

export function makeApp() {
  const state = { t: T0 };
  const clock = { now: () => new Date(state.t) };
  const app = createApp({ clock, projects: seed });
  const call = (method, path, { role = 'member', body, query } = {}) =>
    app.handle({ method, path, headers: { 'x-role': role }, body, query });
  return { app, state, call, clock };
}

export function ids(res) {
  return res.body.projects.map((p) => p.id);
}
