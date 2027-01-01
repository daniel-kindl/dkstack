/** The pages of the group Design. */
import type { Block, Scene } from '../blocks.ts';
import { board, header, key, plate } from '../scenes.ts';
import { one, page, pile, row } from './kit.ts';
import { stack, type Part } from './part.ts';

/** The screen of an app for shared costs, in three ideas. */
const idea = (kind: 'number' | 'table' | 'pairs', x = 0, isKey = false): Block[] => {
  const look = isKey ? 'key' : 'plain';
  const at = (left: number, up: number): Block['at'] => [x + left, 0.3, up];
  const head: Block = { at: at(0.25, 2.5), size: [2.5, 0.12, 0.3], look: 'dark' };
  const inside: Block[] =
    kind === 'number'
      ? [{ at: at(0.25, 0.9), size: [2.5, 0.2, 1.3], look, words: '12.00' }]
      : kind === 'table'
        ? [1.75, 1, 0.25].map((up) => ({ at: at(0.25, up), size: [2.5, 0.15, 0.55], look }))
        : [0, 1].flatMap((line): Block[] => [
            { at: at(0.25, 0.35 + line * 1.05), size: [0.8, 0.2, 0.8], look },
            { at: at(1.2, 0.65 + line * 1.05), size: [0.6, 0.1, 0.2], look: 'dark' },
            { at: at(1.95, 0.35 + line * 1.05), size: [0.8, 0.2, 0.8], look },
          ]);
  return [{ at: [x, 0, 0], size: [3, 0.3, 3] }, head, ...inside];
};

const designUi: readonly Part[] = [
  {
    title: 'Design a UI',
    says: 'It does the drawing and you do the choosing.',
    scene: {
      blocks: [...idea('table', 0), ...idea('number', 3.5, true), ...idea('pairs', 7)],
      things: [{ at: [5.9, 0.6, 1.1], kind: 'cursor', step: 10 }],
    },
    label: 'Three screens of one app. The middle one is green, with your pointer on it.',
  },
  {
    title: 'Understand',
    cards: [
      {
        scene: row(['Anna', 'Ben', 'Chris']),
        title: 'It asks who uses it.',
        label: 'Anna, Ben and Chris.',
      },
      {
        scene: one('plain', undefined, { words: '12.00', you: 'who owes me?' }),
        title: 'It asks what they want from it.',
        label: 'The screen says 12.00. You ask: who owes me?',
      },
    ],
  },
  {
    title: 'Show',
    says: 'You get three different ideas to compare.',
    cards: [
      { scene: alone('number'), title: 'One big number', label: 'A screen with 12.00 in large.' },
      { scene: alone('table'), title: 'A table', label: 'A screen with three rows.' },
      {
        scene: alone('pairs'),
        title: 'Who pays whom',
        label: 'A screen with two pairs of people.',
      },
    ],
  },
  {
    title: 'Decide',
    cards: [
      {
        scene: row(['A', { words: 'B', look: 'key' }, 'C'], {
          things: [{ at: [1.9, 0.9, 1.1], kind: 'cursor', step: 14 }],
        }),
        title: 'You pick.',
        label: 'A, B and C, with your pointer on B.',
      },
      {
        scene: row(
          [
            { words: 'A', look: 'open' },
            { words: 'D', look: 'key' },
          ],
          { you: 'no' },
        ),
        title: 'Say no and it tries something else.',
        label: 'You say no to A, and D takes its place.',
      },
      {
        scene: pile([{ words: 'v3', look: 'key' }, 'v2', 'v1']),
        title: 'It keeps the old versions.',
        label: 'Versions 1, 2 and 3.',
      },
    ],
  },
  {
    title: 'Record',
    says: 'The next agent can see what you chose.',
    scene: stack([
      { name: 'One big number', note: 'Approved', look: 'key' },
      { name: 'A table', note: 'Rejected', look: 'open' },
      { name: 'Who pays whom', note: 'Rejected', look: 'open' },
    ]),
  },
  {
    title: 'Build it, only when asked',
    cards: [
      {
        scene: one('open', undefined, { you: 'looks good' }),
        title: 'Liking a mockup isn’t a yes to build it.',
        label: 'You say: looks good. Nothing is built.',
      },
      {
        scene: one('key', 'check', { you: 'build it' }),
        title: 'It builds it when you say so.',
        label: 'You say: build it. Now it is built.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Decided', note: 'You went with the one big number', look: 'key' },
      { name: 'Mockups', note: 'Links to all three' },
      { name: 'Not checked', note: 'A real phone, there isn’t one here', look: 'open' },
      { name: 'Next', note: 'Say yes and it builds it' },
    ]),
  },
];

/** One idea alone, as a small picture. */
function alone(kind: Parameters<typeof idea>[0]): Scene {
  return plate(idea(kind, 0, true));
}

const TIMES = ['18:00', '19:00', '20:00'];

const reviewUi: readonly Part[] = [
  {
    title: 'Review a UI',
    says: 'It marks the spots where people get stuck.',
    scene: {
      blocks: [
        { at: [0, 0, 0], size: [5.8, 0.35, 4.6] },
        { at: [0.3, 0.35, 3.8], size: [5.2, 0.15, 0.5], look: 'dark' },
        ...TIMES.map((time, index): Block => ({
          at: [0.3 + index * 1.8, 0.35, 2.5],
          size: [1.6, 0.2, 0.9],
          words: time,
        })),
        { at: [0.3, 0.35, 1.4], size: [5.2, 0.15, 0.75], words: 'Name' },
        { ...key([0.3, 0.35, 0.3], [0, 1, 0], [5.2, 0.2, 0.8]), look: 'wrong', words: 'Error 2' },
      ],
      things: [{ at: [5, 0.55, 0.6], kind: 'lens', step: 10 }],
    },
    label:
      'A page to book a table with three times. A lens is over the button, which says: Error 2.',
  },
  {
    title: 'Use it',
    says: 'It tries to book a table, like anyone would.',
    scene: row(['Open', '19:00', 'Anna', { words: 'Error 2', look: 'wrong' }], {
      isLarge: true,
      badge: 'fail',
    }),
    label: 'Four steps: open the page, pick 19:00, enter Anna, and get Error 2.',
  },
  {
    title: 'Check it',
    cards: [
      {
        scene: board([
          header,
          { at: [0.3, 0.3, 1], size: [1.35, 0.15, 1.05] },
          { ...key([1.95, 0.3, 0.55], [0, 0.7, 0.45], [1.35, 0.15, 1.05]), look: 'wrong' },
        ]),
        title: 'Is everything in its place?',
        label: 'One box is out of line.',
      },
      {
        scene: pile([
          { words: 'Error 2', look: 'open' },
          { words: 'Table full', look: 'key' },
        ]),
        title: 'Do the words help?',
        label: '“Error 2” becomes “Table full”.',
      },
      {
        scene: pile(['Empty', 'Loading', { words: 'Error', look: 'key', badge: 'fail' }]),
        title: 'Does each state work?',
        label: 'Empty and loading are fine. Error is not.',
      },
      {
        scene: plate(
          [1440, 768, 390].map((width, index): Block => ({
            at: [index * 0.5, index * 1.2, 0],
            size: [3.1 - index * 0.8, 0.25, 2.2 - index * 0.35],
            words: [String(width), ''],
            isCode: true,
            from: [0, 0, 0.8],
            step: index * 4,
          })),
        ),
        title: 'Does it fit every screen?',
        label: 'Screens of 390, 768 and 1440 pixels.',
      },
      {
        scene: pile([
          { words: 'Dark 18.0', badge: 'pass' },
          { words: 'Pale 2.05', look: 'open', badge: 'fail' },
        ]),
        title: 'Can everyone read it?',
        label: 'Dark text has a contrast of 18.0 and passes. Pale text has 2.05 and fails.',
      },
      {
        scene: row([{ look: 'open' }, { look: 'plain' }, { look: 'key' }], { badge: 'clock' }),
        title: 'Does it move the right way?',
      },
    ],
  },
  {
    title: 'Prove it',
    cards: [
      {
        scene: page(['Pale hint', 'has 2.05', 'needs 4.5'], { badge: 'lens' }),
        title: 'Every problem comes with proof.',
        label: 'The note says: pale hint has 2.05, needs 4.5.',
      },
      {
        scene: one('open', undefined, { agent: 'I like blue', badge: 'fail' }),
        title: 'Its own taste doesn’t count.',
        label: 'The agent says: I like blue. It is crossed out.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Ready?', note: 'Not yet, because nobody can book' },
      { name: 'Fix first', note: 'The “Error 2” after Submit', look: 'key' },
      { name: 'Gap', note: 'Nobody tried a screen reader', look: 'open' },
      { name: 'Next', note: 'Say yes and it fixes all four' },
    ]),
  },
];

export const design: Readonly<Record<string, readonly Part[]>> = {
  'design-ui': designUi,
  'review-ui': reviewUi,
};
