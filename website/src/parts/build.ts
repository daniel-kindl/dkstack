/** The pages of the group Build and fix. */
import { group, type Block, type Look, type Scene } from '../blocks.ts';
import { board, header, key, level, plate, row } from '../scenes.ts';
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
    says: 'March should say 1,024. It says 812.',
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
        title: 'One command shows the bug.',
      },
      {
        scene: plate(
          [0, 1, 2].flatMap((time) => tower(time * 1.6, 3 + time * 4)),
          { unit: 29 },
        ),
        title: 'It fails the same way every time.',
      },
      {
        scene: plate(
          [
            ...[0, 1, 3].map((month): Block => ({
              at: [month * 1.15, -month * 1.15, 0],
              look: 'open',
            })),
            key([2.3, -2.3, 0]),
          ],
          { unit: 25 },
        ),
        title: 'It cuts the data down to one month.',
      },
    ],
  },
  {
    title: 'Find the cause',
    says: 'It tests each suspect until one is left.',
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
    says: 'Take the bug out and March is right. Put it back and it’s wrong again.',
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
        title: 'It tells you why and leaves the code alone.',
      },
      { ask: 'fix it', scene: sales('key'), title: 'It tells you why and fixes it.' },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Cause', note: 'Every refund counts twice' },
      { name: 'Evidence', note: 'report.ts, line 42' },
      { name: 'Missed because', note: 'No test had a refund' },
      { name: 'Fix', note: 'Count each refund once', look: 'key' },
    ]),
    label: 'A stack with four layers: the cause, the evidence, why it was missed, and the fix.',
  },
];

/** A named block in a line, with its name in front of it. */
const names = (texts: readonly string[], pitch: number, depth: number): Scene['labels'] =>
  texts.map((text, index) => ({ at: [index * pitch + pitch / 2, depth, 0], text }));

const SHOP = ['Search', 'Cart', 'Coupon', 'Pay', 'Ship'];
const STEPS = ['Code', 'Commit', 'Push', 'Deploy'];

/** The place where a code goes in, and what somebody puts there. */
const slot = (blocks: readonly Block[]): Scene =>
  plate([{ at: [0, 0, 0], size: [2, 2, 0.4] }, ...blocks], { unit: 34 });

/** The code SAVE10 of a shop. */
const buildChange: readonly Part[] = [
  {
    title: 'Build a change',
    says: 'The new piece goes in and nothing else breaks.',
    scene: {
      unit: 44,
      blocks: SHOP.map((name, index): Block => ({
        at: [index * 1.5, 0, 0],
        size: [1.5, 1.5, 1.5],
        ...(name === 'Coupon' ? { look: 'key', from: [0, 0, 1.6], step: 6 } : {}),
      })),
      floors: [[-0.5, -0.5, 8.5, 4]],
      labels: names(SHOP, 1.5, 2.4),
    },
    label: 'A row of five blocks: Search, Cart, Coupon, Pay and Ship. Coupon is new.',
  },
  {
    title: 'Understand',
    says: 'It writes down what you’ll see when it’s done.',
    scene: stack([
      { name: 'The code works', note: 'SAVE10 takes 10% off', look: 'key' },
      { name: 'The code is old', note: 'The shop says it has expired' },
      { name: 'The signal drops', note: 'The cart is still there' },
    ]),
    label: 'A stack with three results: the code works, the code is old, and the signal drops.',
  },
  {
    title: 'Fail first',
    says: 'The test comes before the code.',
    cards: [
      {
        scene: board([
          header,
          { at: [0.3, 0.3, 0.3], size: [1.35, 0.15, 1.75] },
          key([1.95, 0.3, 0.9], [0, 1, 0], [1.35, 0.2, 0.55]),
        ]),
        title: 'It tests what a customer sees.',
      },
      { scene: level(false), title: 'It runs the test and sees it fail.' },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            { at: [1, 0, 0], look: 'open' },
            { at: [2, 0, 0] },
            key([1, 2, 0], [0, 0, 1]),
          ],
          { unit: 34 },
        ),
        title: 'It makes sure the missing code is why.',
      },
    ],
  },
  {
    title: 'Make it pass',
    says: 'It finishes one before it starts the next.',
    cards: [
      { scene: row(['key', 'open', 'open']), title: 'The 10% comes off.' },
      { scene: row(['plain', 'key', 'open']), title: 'The old code is refused.' },
      { scene: row(['plain', 'plain', 'key']), title: 'The cart is still there.' },
    ],
  },
  {
    title: 'Use it for real',
    says: 'It opens the shop and tries to break it.',
    cards: [
      { scene: slot([{ at: [0.5, 0.5, 0.4], look: 'open' }]), title: 'No code' },
      {
        scene: slot([
          { at: [0.2, 0.7, 0.4], size: [1.6, 0.6, 1.3], look: 'dark', from: [0, 0, 1], step: 3 },
        ]),
        title: 'A wrong code',
      },
      {
        scene: slot([key([0.5, 0.5, 0.4]), { ...key([0.5, 0.5, 1.4]), step: 12 }]),
        title: 'The same code twice',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            { at: [1, 0.3, 0.3], size: [1.3, 0.4, 0.4], look: 'open' },
            { at: [2.3, 0, 0] },
          ],
          { unit: 36 },
        ),
        title: 'No signal',
      },
    ],
  },
  {
    title: 'Limits',
    says: 'It won’t commit, push or deploy until you say so.',
    scene: {
      unit: 44,
      blocks: [
        key([0.3, 0.2, 0], [0, 0, 1.2], [1.2, 1.2, 1.2]),
        { at: [1.95, -0.3, 0], size: [0.25, 2.2, 2], look: 'dark', from: [0, 0, 1.4], step: 10 },
        ...[1, 2, 3].map((step): Block => ({
          at: [step * 1.8 + 0.8, 0.2, 0],
          size: [1.2, 1.2, 1.2],
          look: 'open',
        })),
      ],
      floors: [[-0.5, -0.5, 8.6, 4]],
      labels: STEPS.map((text, step) => ({
        at: [step * 1.8 + (step > 0 ? 1.4 : 0.9), 2.5, 0],
        text,
      })),
    },
    label: 'A wall stands after the block Code. Commit, Push and Deploy are behind it.',
  },
  {
    title: 'Report',
    says: 'You see what it proved and what it couldn’t.',
    scene: stack([
      { name: 'Changed', note: 'SAVE10 takes 10% off' },
      { name: 'Proof', note: 'Failed before, passes now' },
      { name: 'Not run', note: 'There’s no iPhone here', look: 'open' },
      { name: 'Next', note: 'Say yes to show what you saved', look: 'key' },
    ]),
    label: 'A stack with four layers: what changed, the proof, what did not run, and what is next.',
  },
];

/** Code that works out a price with tax. */
const simplifyCode: readonly Part[] = [
  {
    title: 'Simplify code',
    says: 'It does the same as before, and now you can follow it.',
    scene: {
      unit: 44,
      blocks: [
        ...group([4, 4, 4], (x, y, z) => ({
          at: [x * 0.6, y * 0.6, z * 0.6],
          size: [0.6, 0.6, 0.6],
          look: (x * 3 + y * 5 + z * 7) % 4 === 0 ? 'dark' : 'plain',
        })),
        ...[0, 1].map((z): Block => ({
          at: [4.6, 0, z * 1.2],
          size: [2.4, 2.4, 1.2],
          look: 'key',
          from: [0, 0, 1.2],
          step: 6 + z * 6,
        })),
      ],
      floors: [[-0.5, -0.5, 8, 4.3]],
      labels: [
        { at: [1.2, 3.2, 0], text: 'Before' },
        { at: [5.8, 3.2, 0], text: 'After' },
      ],
    },
    label: 'A cube of 64 small blocks, and the same cube of two blocks.',
  },
  {
    title: 'Find the cost',
    says: 'It looks for the code that slows you down.',
    cards: [
      {
        scene: plate(
          [0, 1, 2].flatMap((x): Block[] => [
            { at: [x * 1.4, 0, 0] },
            { ...key([x * 1.4, 0, 1], [0, 0, 1], [1, 1, 0.5]), step: 3 + x * 4 },
          ]),
          { unit: 33 },
        ),
        title: 'The same rule in three places.',
      },
      {
        scene: plate(
          [...group([2, 1, 2]), { at: [0.5, 2.1, 0], look: 'dark', from: [0, -0.6, 0], step: 4 }],
          { unit: 33 },
        ),
        title: 'Code that nobody calls.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [3, 3, 0.4] },
            { at: [0.45, 0.45, 0.4], size: [2.1, 2.1, 0.4], look: 'dark' },
            { at: [0.9, 0.9, 0.8], size: [1.2, 1.2, 0.4] },
            key([1.2, 1.2, 1.2], [0, 0, 1], [0.6, 0.6, 0.6]),
          ],
          { unit: 32 },
        ),
        title: 'Wrappers around wrappers.',
      },
      {
        scene: row(['plain', 'plain'], 36),
        title: 'Two that only look alike.',
        text: 'Those both stay.',
      },
    ],
  },
  {
    title: 'Pin the behavior',
    says: 'First it pins down what the code does today.',
    cards: [
      { scene: level(true), title: 'It adds the tests that are missing.' },
      { scene: level(false), title: 'It breaks the code to see them fail.' },
    ],
  },
  {
    title: 'Take small steps',
    says: 'The tests run after every step.',
    cards: [
      {
        scene: plate(
          [1, 2, 3].map((height, x) => ({
            at: [x * 1.05, 0, 0],
            size: [1, 1.3, height * 0.6],
            look: x === 2 ? 'key' : 'plain',
            ...(x === 2 ? { from: [0, 0, 1] as const, step: 5 } : {}),
          })),
          { unit: 35 },
        ),
        title: 'It changes one thing at a time.',
      },
      {
        scene: plate(
          [1, 2, 3].map((height, x) => ({
            at: [x * 1.05, 0, 0],
            size: [1, 1.3, height * 0.6],
            look: x === 2 ? 'open' : x === 1 ? 'key' : 'plain',
          })),
          { unit: 35 },
        ),
        title: 'If a test breaks, it goes back a step.',
      },
      {
        scene: plate(
          group([3, 1, 2], (x, _y, z) => (x === 1 && z === 1 ? { look: 'dark' } : {})),
          { unit: 35 },
        ),
        title: 'If it finds a bug, it tells you and leaves it.',
      },
    ],
  },
  {
    title: 'Report',
    says: 'You get the bugs it found too.',
    scene: stack([
      { name: 'Simpler', note: 'Three copies are now one rule' },
      { name: 'Checks', note: 'All 12 still pass' },
      { name: 'Bug found', note: 'The tip loses a cent', look: 'dark' },
      { name: 'Next', note: 'Say yes and it fixes the cent', look: 'key' },
    ]),
    label: 'A stack with four layers: what is simpler, the checks, a bug, and what is next.',
  },
];

/** The seconds of each part of a report that took 4.2 seconds. The blocks have the same scale. */
const SECONDS = { Read: 3.9, Add: 0.2, Draw: 0.1 };

const optimizePerformance: readonly Part[] = [
  {
    title: 'Optimize performance',
    says: 'It times it before and after.',
    scene: {
      unit: 40,
      blocks: [
        { at: [0, 0, 0], size: [1.6, 1.6, 4.2], from: [0, 0, 0.6], step: 2 },
        key([3.4, 0, 0], [0, 0, 2], [1.6, 1.6, 0.3]),
      ],
      floors: [[-0.5, -0.5, 6, 3.9]],
      labels: [
        { at: [0.8, 2.5, 0], text: '4.2 s' },
        { at: [4.2, 2.5, 0], text: '0.3 s' },
      ],
    },
    label: 'A high tower for 4.2 seconds, and a flat orange one for 0.3 seconds.',
  },
  {
    title: 'Measure',
    says: 'Reading the file takes almost all of it.',
    scene: {
      unit: 50,
      blocks: Object.entries(SECONDS).map(([name, seconds], index): Block => ({
        at: [0, index * 1.5, 0],
        size: [seconds * 1.3, 0.9, 0.7],
        look: name === 'Read' ? 'key' : 'plain',
        from: [-0.6, 0, 0],
        step: index * 4,
      })),
      floors: [[-0.4, -0.4, 6, 4.7]],
      labels: Object.entries(SECONDS).map(([name, seconds], index) => ({
        at: [-1.35, index * 1.5 + 0.75, 0],
        text: name,
        note: `${String(seconds)} s`,
      })),
    },
    label: 'Three bars: 3.9 seconds to read, 0.2 seconds to add and 0.1 seconds to draw.',
  },
  {
    title: 'Change one thing',
    cards: [
      {
        scene: plate(
          [
            key([0, 0, 0], [0, 0, 1], [1.3, 1.3, 0.5]),
            { at: [0, 0, 0.5], size: [1.3, 1.3, 1.7], look: 'open' },
          ],
          { unit: 38 },
        ),
        title: 'It starts with work nobody needs.',
      },
      { scene: row(['plain', 'key', 'plain'], 36), title: 'It makes one change, then measures.' },
      { scene: level(true), title: 'The result has to stay right.' },
    ],
  },
  {
    title: 'Measure again',
    cards: [
      {
        scene: plate(
          [{ at: [0, 0, 0], size: [1, 1, 2.8] }, key([1.5, -1.5, 0], [0, 0, 1.4], [1, 1, 0.2])],
          { unit: 38 },
        ),
        title: 'A lot faster, so it stays.',
        text: 'From 4.2 s to 0.3 s',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1, 1, 1.5] },
            { at: [1.5, -1.5, 0], size: [1, 1, 1.45], look: 'open' },
          ],
          { unit: 38 },
        ),
        title: 'No real difference, so it’s undone.',
        text: 'From 0.30 s to 0.29 s',
      },
    ],
  },
  {
    title: 'Report',
    says: 'You get the numbers and how it got them.',
    scene: stack([
      { name: 'Result', note: '4.2 s before, 0.3 s now', look: 'key' },
      { name: 'Measured with', note: '20,000 rows, 10 runs' },
      { name: 'Trade-off', note: 'None this time' },
      { name: 'Guard', note: 'A test fails above 0.5 s', look: 'dark' },
    ]),
    label: 'A stack with four layers: the result, how it was measured, the trade-off and a guard.',
  },
];

/** A wall. The function gives the look of a stone, or nothing for a hole. */
const wall = (stones: Parameters<typeof group>[1], more: readonly Block[] = []): Scene =>
  plate([...group([4, 1, 3], stones), ...more], { unit: 27 });

const GUESSES = ['1234', 'qwerty', 'letmein', 'You'];

/** The login of a shop. */
const fixRisks: readonly Part[] = [
  {
    title: 'Fix risks',
    says: 'Nobody can guess their way in, and you still can get in.',
    scene: {
      unit: 42,
      blocks: [
        ...group([7, 1, 3], (x, _y, z) => (x === 6 && z === 0 ? undefined : {})),
        ...[0, 1, 2].map((guess): Block => ({
          at: [guess * 2, 2.2, 0],
          look: 'dark',
          from: [0, 1.2, 0],
          step: 3 + guess * 3,
        })),
        key([6, 0.35, 0], [0, 2.2, 0]),
      ],
      floors: [[-0.5, -0.5, 8.2, 5.2]],
      labels: GUESSES.map((text, guess) => ({
        at: [guess * 2 + 0.5, guess === 3 ? 2.4 : 4, 0],
        text,
      })),
    },
    label: 'Three dark blocks stop at a wall: 1234, qwerty and letmein. You go through the door.',
  },
  {
    title: 'Rank',
    says: 'It starts with what’s likely and would hurt most.',
    cards: [
      {
        scene: plate([key([0, 0, 0], [0, 0, 0.7], [1.4, 1.4, 2.4])], { unit: 38 }),
        title: 'Guessed passwords',
        text: 'Likely, and it opens accounts.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.4, 1.4, 1.3] }], { unit: 38 }),
        title: 'Lost orders',
        text: 'Only when the connection drops.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.4, 1.4, 0.4] }], { unit: 38 }),
        title: 'An old library',
        text: 'The shop never calls the weak part.',
      },
    ],
  },
  {
    title: 'Fix the worst first',
    cards: [
      {
        scene: wall(
          (x, _y, z) => (x === 2 && z === 1 ? undefined : {}),
          [{ at: [2, 1.9, 1], size: [0.9, 0.9, 0.9], look: 'dark', from: [0, 1, 0], step: 4 }],
        ),
        title: 'It shows the hole with a safe test.',
      },
      {
        scene: wall((x, _y, z) => (x === 2 && z === 1 ? key([x, 0, z], [0, 1.6, 0]) : {})),
        title: 'It closes it with the smallest change.',
      },
      {
        scene: wall(
          (x, _y, z) => (x === 3 && z === 0 ? undefined : {}),
          [key([3, 0.35, 0], [0, 1.8, 0])],
        ),
        title: 'It checks that you can still log in.',
      },
    ],
  },
  {
    title: 'Report',
    says: 'Only you can decide to live with a risk.',
    cards: [
      {
        scene: plate([key([0, 0, 0])], { unit: 44 }),
        title: 'Fixed',
        text: 'Guessed passwords',
      },
      {
        scene: plate([{ at: [0, 0, 0], look: 'open' }], { unit: 44 }),
        title: 'Proposed',
        text: 'Lost orders',
      },
      {
        scene: plate([{ at: [0, 0, 0], look: 'dark' }], { unit: 44 }),
        title: 'Accepted by you',
        text: 'The old library',
      },
    ],
  },
];

const FIXES = ['Note', 'Flag', 'Script', 'Test'];

/** The commands of one project. */
const setUpChecks: readonly Part[] = [
  {
    title: 'Set up checks',
    says: 'A check takes eight seconds. Guessing took two hours.',
    scene: {
      unit: 42,
      blocks: [
        ...group([3, 3, 3], (x, y, z) => ({
          look: 'dark',
          from: [0, 0, 0.8],
          step: (x + y + z) * 2,
        })),
        key([5, 1, 0]),
      ],
      floors: [[-0.5, -0.5, 7.4, 5.2]],
      labels: [
        { at: [1.5, 3.9, 0], text: '2 hours' },
        { at: [5.5, 3, 0], text: '8 seconds' },
      ],
    },
    label: 'A large dark cube for two hours, and one orange block for eight seconds.',
  },
  {
    title: 'Find the gaps',
    says: 'It runs every command it finds. What has none is a gap.',
    scene: stack([
      { name: 'Run', note: 'npm start' },
      { name: 'Use', note: 'Nothing yet', look: 'open' },
      { name: 'Check', note: 'npm test' },
      { name: 'Reproduce', note: 'Nothing yet', look: 'open' },
      { name: 'Diagnose', note: 'logs/app.log' },
      { name: 'Oracle', note: 'tests/accept' },
    ]),
    label: 'A stack with six layers. Use and Reproduce are gaps.',
  },
  {
    title: 'Close the largest',
    says: 'If a note does the job, it doesn’t write a script.',
    scene: {
      unit: 44,
      blocks: [0.4, 1, 1.7, 2.5].map((height, index): Block => ({
        at: [index * 1.7, 0, 0],
        size: [1.3, 1.3, height],
        look: index === 0 ? 'key' : 'plain',
        from: [0, 0, 0.7],
        step: index * 4,
      })),
      floors: [[-0.5, -0.5, 7.4, 3.8]],
      labels: FIXES.map((text, index) => ({ at: [index * 1.7 + 0.65, 2.3, 0], text })),
    },
    label: 'Four blocks that get higher: a note, a flag, a script and a test. The note is orange.',
  },
  {
    title: 'Prove each command',
    cards: [
      { scene: level(false), title: 'Break the code and the check fails.' },
      { scene: level(true), title: 'Put it back and the check passes.' },
    ],
  },
  {
    title: 'The map',
    says: 'The commands go in AGENTS.md, where the next agent finds them.',
    scene: {
      unit: 42,
      blocks: [
        { at: [0, 0, 0], size: [5, 0.35, 3.4], look: 'key' },
        ...[3.6, 2.6, 4, 3].map((width, line): Block => ({
          at: [0.5, 0.35, 2.55 - line * 0.65],
          size: [width, 0.12, 0.28],
          look: 'dark',
          from: [0, 0.8, 0],
          step: 4 + line * 4,
        })),
        ...[0.2, 2, 3.8].map((x): Block => ({ at: [x, 2.6, 0], from: [0, 1, 0], step: 20 })),
      ],
      floors: [[-0.5, -0.5, 6.2, 5]],
    },
    label: 'An orange sheet with four lines. Three blocks stand in front of it.',
  },
  {
    title: 'Report',
    says: 'It ends with one of these.',
    cards: [
      {
        scene: plate(group([2, 2, 2])),
        title: 'Sufficient',
        text: 'The checks were fine, so nothing changed.',
      },
      {
        scene: plate(group([2, 2, 2], (x, y, z) => (x + y + z === 3 ? key([x, y, z]) : {}))),
        title: 'Improved',
        text: 'It added commands and ran each one.',
      },
      {
        scene: plate(group([2, 2, 2], (x, y, z) => (x + y + z === 3 ? { look: 'open' } : {}))),
        title: 'Gaps',
        text: 'Something’s still missing, and it says what to do next.',
      },
    ],
  },
];

export const build: Readonly<Record<string, readonly Part[]>> = {
  'build-change': buildChange,
  'debug-failure': debugFailure,
  'simplify-code': simplifyCode,
  'optimize-performance': optimizePerformance,
  'fix-risks': fixRisks,
  'set-up-checks': setUpChecks,
};
