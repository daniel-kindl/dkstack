/** The pages of the group Build and fix. */
import { group, type Block, type Look, type Scene } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { stack, type Part } from './part.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr'];
const SALES = [2, 3, 4, 5];

/** The sales of each month as a tower. `top` is the look of the top block of March. */
const sales = (top: Look): Scene => ({
  unit: 40,
  blocks: SALES.flatMap((height, month) =>
    group([1, 1, height], (_x, _y, z) => ({
      at: [month * 1.7, 0, z],
      from: [0, 0, 0.7],
      step: month * 4 + z * 2,
      ...(month === 2 && z === height - 1 ? { look: top, step: 24 } : {}),
    })),
  ),
  floors: [[-0.6, -0.6, 7.3, 2.9]],
  labels: MONTHS.map((text, month) => ({ at: [month * 1.7 + 0.5, 1.8, 0], text })),
});

const tower = (x: number, step: number): Block[] => [
  { at: [x, 0, 0] },
  { at: [x, 0, 1] },
  { at: [x, 0, 2], look: 'open', step },
];

/** March with the bug in it: its top block is not there. */
const bugIn = plate(
  [{ at: [0, 0, 0] }, key([0, 0, 1], [1.4, 0, 0]), { at: [0, 0, 2], look: 'open' }],
  { unit: 33 },
);

const CAUSES = ['Rounding', 'Time zone', 'Lost orders', 'Refunds'];

/** One bug: March shows 812 and not 1,024. */
const debugFailure: readonly Part[] = [
  {
    title: 'Debug a failure',
    says: 'Where are the missing 212?',
    scene: sales('open'),
    label: 'The sales of four months as towers. The tower of March misses its top block.',
  },
  {
    title: 'Reproduce it',
    cards: [
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [3.4, 2, 0.35], look: 'dark' },
            { at: [0.5, 0.5, 0.35] },
            { at: [0.5, 0.5, 1.35] },
            key([1.9, 0.5, 0.35]),
          ],
          { unit: 33 },
        ),
        title: 'One command.',
      },
      {
        scene: plate(
          [0, 1, 2].flatMap((time) => tower(time * 1.6, 3 + time * 4)),
          { unit: 29 },
        ),
        title: 'The same failure each time.',
      },
      {
        scene: plate(
          [
            ...group([3, 3, 1], (x, y) => ({ at: [x * 1.25, y * 1.25, 0], look: 'open' })),
            key([4.6, 1.25, 0], [-3.35, 0, 0]),
          ],
          { unit: 27 },
        ),
        title: 'Shrink it to one month.',
      },
    ],
  },
  {
    title: 'Find the cause',
    says: 'It rules causes out, one by one.',
    cards: CAUSES.map((title, index) => ({
      scene: plate(
        [index === CAUSES.length - 1 ? key([0, 0, 0], [0, 0, 1]) : { at: [0, 0, 0], look: 'open' }],
        { unit: 44 },
      ),
      title,
    })),
  },
  {
    title: 'Prove it',
    says: 'The failure comes and goes with its cause.',
    cards: [
      { scene: bugIn, title: 'Bug in' },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            { at: [0, 0, 1] },
            { at: [0, 0, 2], from: [0, 0, 0.9], step: 12 },
            { at: [1.7, 0, 0], look: 'key', from: [-1.7, 0, 1], step: 8 },
          ],
          { unit: 33 },
        ),
        title: 'Bug out',
      },
      { scene: bugIn, title: 'Bug back in' },
    ],
  },
  {
    title: 'Fix, only when asked',
    cards: [
      {
        ask: 'why is the total wrong?',
        scene: sales('open'),
        title: 'You get the cause.',
      },
      { ask: 'fix it', scene: sales('key'), title: 'You get the cause and the fix.' },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Cause', note: 'Each refund counts twice.' },
      { name: 'Evidence', note: 'report.ts, line 42' },
      { name: 'Missed because', note: 'No test had a refund.' },
      { name: 'Fix', note: 'Count each refund once.', look: 'key' },
    ]),
    label: 'A stack with four layers: the cause, the evidence, why it was missed, and the fix.',
  },
];

export const build: Readonly<Record<string, readonly Part[]>> = {
  'debug-failure': debugFailure,
};
