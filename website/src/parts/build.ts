/** The pages of the group Build and fix. */
import { group, type Block, type Look, type Scene, type Thing } from '../blocks.ts';
import { board, header, key, plate } from '../scenes.ts';
import { agent, one, piles, ruledOut, terminal, verdict } from './kit.ts';
import { stack, type Part } from './part.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr'];
const SALES = [2, 3, 4, 5];

/** The sales of each month as a tower. `top` is the look of the top block of March. */
const sales = (top: Look): Scene => ({
  blocks: SALES.flatMap((height, month) =>
    group([1, 1, height], (_x, _y, z) => ({
      at: [month * 1.7, 0, z],
      from: [0, 0, 0.7],
      step: month * 4 + z * 2,
      ...(month === 2 && z === height - 1 ? { look: top, step: 24 } : {}),
    })),
  ),
  floors: [[-0.6, -0.6, 7.3, 2.9]],
  things:
    top === 'open'
      ? [{ at: [3.9, 0.5, 4.15], kind: 'agent', words: '212?', step: 28 }]
      : [{ at: [3.9, 0.5, 4.15], kind: 'agent', words: '1,024', step: 28 }],
  labels: MONTHS.map((text, month) => ({ at: [month * 1.7 + 0.5, 1.8, 0], text })),
});

/** The total of March with the bug in the code, and without it. */
const march = (hasBug: boolean): Scene =>
  plate(
    [
      { at: [0, 0, 0], size: [2.4, 1, 1], words: hasBug ? '812' : '1,024' },
      hasBug
        ? { ...key([0.5, 0, 1], [1.4, 0, 0]), look: 'wrong', sign: 'bug' }
        : { at: [0.5, 0, 1], look: 'open' },
    ],
    { things: [{ at: [2.4, 0.1, 1.25], kind: hasBug ? 'fail' : 'pass', step: 12 }] },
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
        scene: terminal(['$ npm test', 'March: 812'], 'fail'),
        title: 'One command shows the bug.',
        label: 'npm test fails, with 812 for March.',
      },
      {
        scene: plate(
          [0, 1, 2].map((time): Block => ({
            at: [0, 0, (2 - time) * 0.95],
            size: [2.4, 1, 0.9],
            words: '812',
            from: [0, 0, 0.8],
            step: (2 - time) * 5,
          })),
          {
            things: [0, 1, 2].map((time): Thing => ({
              at: [2.75, 0.5, time * 0.95 + 0.45],
              kind: 'fail',
              step: time * 5 + 4,
            })),
          },
        ),
        title: 'It fails the same way every time.',
        label: 'Three runs. Each one fails with 812.',
      },
      {
        scene: plate(
          MONTHS.map((month, index): Block => ({
            at: [index * 1.3, 0, 0],
            size: [1.3, 1.2, 1.1],
            words: month,
            look: month === 'Mar' ? 'key' : 'open',
          })),
        ),
        title: 'It cuts the data down to one month.',
        label: 'Only March is left. January, February and April are out.',
      },
    ],
  },
  {
    title: 'Find the cause',
    says: 'It tests each suspect until one is left.',
    cards: CAUSES.map((title, index) => ({
      scene: index === CAUSES.length - 1 ? one('wrong', 'bug') : ruledOut(),
      title,
      label: index === CAUSES.length - 1 ? 'This is the bug.' : 'Ruled out.',
    })),
  },
  {
    title: 'Prove it',
    says: 'Take the bug out and March is right. Put it back and it’s wrong again.',
    cards: [
      { scene: march(true), title: 'Bug in', label: 'March says 812, which is wrong.' },
      {
        scene: march(false),
        title: 'Bug out',
        label: 'March says 1,024, which is right.',
      },
      { scene: march(true), title: 'Bug back in', label: 'March says 812, which is wrong again.' },
    ],
  },
  {
    title: 'Fix, only when asked',
    cards: [
      {
        ask: 'why is the total wrong?',
        scene: sales('open'),
        title: 'It tells you why and leaves the code alone.',
        label: 'The tower of March still misses its top block.',
      },
      {
        ask: 'fix it',
        scene: sales('key'),
        title: 'It tells you why and fixes it.',
        label: 'The tower of March is whole and says 1,024.',
      },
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
  },
];

const SHOP = ['Search', 'Cart', 'Coupon', 'Pay', 'Ship'];
const STEPS = ['Code', 'Commit', 'Push', 'Deploy'];

/** A field of the shop with the text that somebody puts in, and what the shop does. */
const field = (text: string, things: readonly Thing[] = []): Scene =>
  plate(
    [
      { at: [0, 0, 0], size: [3.4, 0.5, 0.95], look: 'dark' },
      { at: [0.15, 0.5, 0.15], size: [3.1, 0.12, 0.65], words: text, from: [0, 0.8, 0], step: 3 },
    ],
    { things: [...things, { at: [3.4, 0.1, 1.1], kind: 'pass', step: 10 }] },
  );

/** The three results of the coupon. The first ones are done. */
const results = (done: number): Scene =>
  plate(
    [0, 1, 2].map((index): Block => ({
      at: [index * 1.5, 0, 0],
      size: [1.5, 1.2, 1.2],
      words: ['−10%', 'Old', 'Cart'][index] ?? '',
      look: index === done - 1 ? 'key' : index < done ? 'plain' : 'open',
      ...(index === done - 1 ? { from: [0, 0, 1], step: 5 } : {}),
    })),
  );

/** The code SAVE10 of a shop. */
const buildChange: readonly Part[] = [
  {
    title: 'Build a change',
    says: 'The new piece goes in and nothing else breaks.',
    scene: {
      blocks: SHOP.map((name, index): Block => ({
        at: [index * 1.65, 0, 0],
        size: [1.65, 1.5, 1.5],
        words: name,
        ...(name === 'Coupon' ? { look: 'key', from: [0, 0, 1.6], step: 6 } : {}),
      })),
      floors: [[-0.5, -0.5, 9.25, 2.5]],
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
  },
  {
    title: 'Fail first',
    says: 'The test comes before the code.',
    cards: [
      {
        scene: board(
          [
            header,
            { at: [0.3, 0.3, 1.25], size: [3, 0.15, 0.75], words: 'SAVE10' },
            { ...key([0.3, 0.3, 0.3], [0, 1, 0], [3, 0.2, 0.7]), words: 'Apply' },
          ],
          [{ at: [2.6, 0.5, 0.65], kind: 'cursor', step: 10 }],
        ),
        title: 'It tests what a customer sees.',
        label: 'The code SAVE10 in the shop, with the pointer on Apply.',
      },
      {
        scene: verdict('27.00', '30.00'),
        title: 'It runs the test and sees it fail.',
        label: 'The test wants 27.00 and gets 30.00.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.4, 1.2, 1.2], words: 'Cart' },
            { at: [1.4, 0, 0], size: [1.6, 1.2, 1.2], look: 'open' },
            { at: [3, 0, 0], size: [1.4, 1.2, 1.2], words: 'Pay' },
          ],
          { things: [{ at: [1.9, 0.9, 0.9], kind: 'lens', step: 6 }] },
        ),
        title: 'It makes sure the missing code is why.',
        label: 'A lens over the gap between Cart and Pay.',
      },
    ],
  },
  {
    title: 'Make it pass',
    says: 'It finishes one before it starts the next.',
    cards: [
      {
        scene: results(1),
        title: 'The 10% comes off.',
        label: 'The code takes 10% off. The old code and the cart are next.',
      },
      {
        scene: results(2),
        title: 'The old code is refused.',
        label: 'The 10% and the old code are done. The cart is next.',
      },
      {
        scene: results(3),
        title: 'The cart is still there.',
        label: 'The 10%, the old code and the cart are done.',
      },
    ],
  },
  {
    title: 'Use it for real',
    says: 'It opens the shop and tries to break it.',
    cards: [
      {
        scene: field(' ', [{ at: [1.6, 0.6, 0.5], kind: 'cursor', step: 6 }]),
        title: 'No code',
        label: 'The field is empty, and the shop handles it.',
      },
      {
        scene: field('XYZ'),
        title: 'A wrong code',
        label: 'The code is XYZ, and the shop handles it.',
      },
      {
        scene: field('SAVE10 × 2'),
        title: 'The same code twice',
        label: 'The code is SAVE10 two times, and the shop handles it.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [2, 0.35, 3], look: 'dark' },
            { at: [0.15, 0.35, 0.3], size: [1.7, 0.1, 2.4], sign: 'offline' },
          ],
          { things: [{ at: [2, 0.4, 2.9], kind: 'pass', step: 10 }] },
        ),
        title: 'No signal',
        label: 'A phone is offline, and the shop handles it.',
      },
    ],
  },
  {
    title: 'Limits',
    says: 'It won’t commit, push or deploy until you say so.',
    scene: {
      blocks: STEPS.map((text, step): Block => ({
        at: [step * 2.1, 0, 0],
        size: [1.9, 1.5, 1.2],
        words: text,
        look: step === 0 ? 'key' : 'dark',
        from: [0, 0, 1],
        step: step * 3,
      })),
      floors: [[-0.5, -0.5, 9.2, 2.5]],
      things: [{ at: [3.1, 0.9, 2.3], kind: 'you', words: 'not yet', step: 14 }],
    },
    label: 'Four blocks. Code is green. Commit, Push and Deploy are dark, and you say: not yet.',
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
  },
];

/** Code that works out a price with tax. */
const simplifyCode: readonly Part[] = [
  {
    title: 'Simplify code',
    says: 'It does the same as before, and now you can follow it.',
    scene: {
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
          ['Cart', 'Order', 'Mail'].flatMap((name, x): Block[] => [
            { at: [x * 1.75, 0, 0], size: [1.65, 1, 0.8], words: name },
            {
              ...key([x * 1.75, 0, 0.8], [0, 0, 1], [1.65, 1, 0.8]),
              words: 'Tax',
              step: 3 + x * 4,
            },
          ]),
        ),
        title: 'The same rule in three places.',
        label: 'Cart, Order and Mail each have their own tax.',
      },
      {
        scene: plate(
          [{ at: [0, 0, 0], size: [2.6, 1.2, 1], look: 'dark', words: 'oldTax()', isCode: true }],
          { things: [{ at: [1.1, 0.4, 1.3], kind: 'agent', words: 'zzz', step: 5 }] },
        ),
        title: 'Code that nobody calls.',
        label: 'Nothing calls oldTax().',
      },
      {
        scene: plate(
          [0, 1, 2, 3].map((layer): Block => ({
            at: [0, 0, (3 - layer) * 0.72],
            size: [2.6, 1.4, 0.7],
            words: layer === 3 ? 'add()' : 'wrap()',
            isCode: true,
            look: layer === 3 ? 'key' : 'plain',
            from: [0, 0, 0.8],
            step: (3 - layer) * 3,
          })),
        ),
        title: 'Wrappers around wrappers.',
        label: 'Three times wrap() over one add().',
      },
      {
        scene: plate(
          ['Tax', 'Tip'].flatMap((name, index): Block[] => [
            { at: [index * 1.5, -index * 1.5, 0], size: [1.6, 1, 0.8], words: name, look: 'dark' },
            { at: [index * 1.5, -index * 1.5, 0.8], size: [1.6, 1, 0.9], words: '20%' },
          ]),
        ),
        title: 'Two that only look alike.',
        label: 'The tax is 20%, and the tip is 20%.',
        text: 'Those both stay.',
      },
    ],
  },
  {
    title: 'Pin the behavior',
    says: 'First it pins down what the code does today.',
    cards: [
      {
        scene: verdict('36.00', '36.00'),
        title: 'It adds the tests that are missing.',
        label: 'The test wants 36.00 and gets 36.00.',
      },
      {
        scene: verdict('36.00', '30.00'),
        title: 'It breaks the code to see them fail.',
        label: 'The test wants 36.00 and gets 30.00.',
      },
    ],
  },
  {
    title: 'Take small steps',
    says: 'The tests run after every step.',
    cards: [
      {
        scene: plate(
          [1, 2, 3].map((height, x): Block => ({
            at: [x * 1.3, 0, 0],
            size: [1.2, 1.2, height * 0.45 + 0.6],
            look: x === 2 ? 'key' : 'plain',
            sign: 'check',
            ...(x === 2 ? { from: [0, 0, 1] as const, step: 5 } : {}),
          })),
        ),
        title: 'It changes one thing at a time.',
      },
      {
        scene: plate(
          [1, 2, 3].map((height, x): Block => ({
            at: [x * 1.3, 0, 0],
            size: [1.2, 1.2, height * 0.45 + 0.6],
            look: x === 2 ? 'open' : x === 1 ? 'key' : 'plain',
            ...(x === 2 ? {} : { sign: 'check' as const }),
          })),
          {
            things: [
              { at: [3.2, 1.2, 1], kind: 'fail', step: 6 },
              { at: [1.9, 0.5, 2.2], kind: 'undo', step: 12 },
            ],
          },
        ),
        title: 'If a test breaks, it goes back a step.',
        label: 'The third step fails, so it goes back to the second.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.7, 1.7, 1.5], look: 'wrong', sign: 'bug' }], {
          things: [{ at: [0.5, 1, 1.85], kind: 'agent', words: 'found this', step: 6 }],
        }),
        title: 'If it finds a bug, it tells you and leaves it.',
        label: 'The agent says: found this.',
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
  },
];

/** The seconds of each part of a report that took 4.2 seconds. The blocks have the same scale. */
const SECONDS = { Draw: 0.1, Add: 0.2, Read: 3.9 };

const optimizePerformance: readonly Part[] = [
  {
    title: 'Optimize performance',
    says: 'It times it before and after.',
    scene: {
      blocks: [
        { at: [0, 0, 0], size: [1.6, 1.6, 4.2], words: '4.2 s', from: [0, 0, 0.6], step: 2 },
        key([3.4, 0, 0], [0, 0, 2], [1.6, 1.6, 0.3]),
      ],
      floors: [[-0.5, -0.5, 6, 3.9]],
      labels: [
        { at: [0.8, 2.5, 0], text: 'Before' },
        { at: [5.2, -0.2, 0], text: '0.3 s', note: 'After', isBeside: true },
      ],
      things: [{ at: [4.2, 0.8, 1.2], kind: 'clock', step: 12 }],
    },
    label: 'A high tower for 4.2 seconds, and a flat green one for 0.3 seconds.',
  },
  {
    title: 'Measure',
    says: 'Reading the file takes almost all of it.',
    scene: {
      blocks: Object.entries(SECONDS).map(([name, seconds], index): Block => ({
        at: [0, index * 1.5, 0],
        size: [seconds * 1.3, 0.9, 0.7],
        look: name === 'Read' ? 'key' : 'plain',
        from: [-0.6, 0, 0],
        step: index * 4,
      })),
      labels: Object.entries(SECONDS).map(([name, seconds], index) => ({
        at: [seconds * 1.3 + 0.25, index * 1.5 + 0.1, 0.1],
        text: `${name} ${String(seconds)} s`,
        isBeside: true,
      })),
    },
    label: 'Three bars: 3.9 seconds to read, 0.2 seconds to add and 0.1 seconds to draw.',
  },
  {
    title: 'Change one thing',
    cards: [
      {
        scene: plate(
          [0, 1, 2].map((z): Block => ({
            at: [0, 0, z * 1.05],
            size: [2.2, 1.2, 1],
            words: 'Read',
            look: z === 0 ? 'key' : 'open',
          })),
          { things: [{ at: [2.2, 1.2, 2.5], kind: 'fail', step: 6 }] },
        ),
        title: 'It starts with work nobody needs.',
        label: 'One Read stays, and two go.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.2, 1.2, 1.2] },
            { ...key([1.3, 0, 0], [0, 0, 1], [1.2, 1.2, 1.2]), sign: 'pen' },
            { at: [2.6, 0, 0], size: [1.2, 1.2, 1.2] },
          ],
          { things: [{ at: [1.9, 0.6, 1.95], kind: 'clock', step: 12 }] },
        ),
        title: 'It makes one change, then measures.',
      },
      {
        scene: verdict('812', '812'),
        title: 'The result has to stay right.',
        label: 'The result was 812 and still is.',
      },
    ],
  },
  {
    title: 'Measure again',
    cards: [
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.6, 1.3, 2.8], words: '4.2 s' },
            key([1.9, -1.9, 0], [0, 0, 1.4], [1.6, 1.3, 0.2]),
          ],
          { things: [{ at: [2.7, -1.2, 0.9], kind: 'pass', step: 10 }] },
        ),
        title: 'A lot faster, so it stays.',
        label: 'A high block becomes a flat one, with a check mark.',
        text: 'From 4.2 s to 0.3 s',
      },
      {
        scene: piles([['0.30 s'], [{ words: '0.29 s', look: 'open' }]], {
          things: [{ at: [3, -1.3, 1.2], kind: 'undo', step: 8 }],
        }),
        title: 'No real difference, so it’s undone.',
        label: 'The second block is only an outline.',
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
  },
];

/** A wall. The function gives the look of a stone, or nothing for a hole. */
const wall = (stones: Parameters<typeof group>[1], more: readonly Block[] = []): Scene =>
  plate([...group([4, 1, 3], stones), ...more]);

const GUESSES = ['1234', 'qwerty', 'letmein'];

/** The login of a shop. */
const fixRisks: readonly Part[] = [
  {
    title: 'Fix risks',
    says: 'Nobody can guess their way in, and you still can get in.',
    scene: {
      blocks: [
        ...group([7, 1, 3], (x, _y, z) => (x === 6 && z === 0 ? undefined : {})),
        ...[0, 1, 2].map((guess): Block => ({
          at: [guess * 2, 2.2, 0],
          size: [1.7, 0.9, 1],
          look: 'dark',
          words: GUESSES[guess] ?? '',
          from: [0, 1.2, 0],
          step: 3 + guess * 3,
        })),
        { ...key([6, 0.35, 0], [0, 2.2, 0]), words: 'You' },
      ],
      floors: [[-0.5, -0.5, 8.2, 4.3]],
    },
    label: 'Three dark blocks stop at a wall: 1234, qwerty and letmein. You go through the door.',
  },
  {
    title: 'Rank',
    says: 'It starts with what’s likely and would hurt most.',
    cards: [
      {
        scene: plate([
          { ...key([0, 0, 0], [0, 0, 0.7], [1.7, 1.4, 2.4]), look: 'wrong', sign: 'alert' },
        ]),
        title: 'Guessed passwords',
        text: 'Likely, and it opens accounts.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.7, 1.4, 1.4], sign: 'offline' }]),
        title: 'Lost orders',
        label: 'The connection is lost.',
        text: 'Only when the connection drops.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.7, 1.4, 0.6], words: 'v1.2' }]),
        title: 'An old library',
        label: 'A flat block: version 1.2.',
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
          [
            {
              at: [1.2, 1.5, 0.4],
              size: [1.9, 0.8, 1],
              look: 'dark',
              words: '1234',
              from: [0, 1, 0],
              step: 4,
            },
          ],
        ),
        title: 'It shows the hole with a safe test.',
        label: 'The password 1234 goes into a hole in the wall.',
      },
      {
        scene: wall((x, _y, z) =>
          x === 2 && z === 1 ? { ...key([x, 0, z], [0, 1.6, 0]), sign: 'lock' } : {},
        ),
        title: 'It closes it with the smallest change.',
        label: 'One block with a lock closes the hole.',
      },
      {
        scene: wall(
          (x, _y, z) => (x === 3 && z === 0 ? undefined : {}),
          [{ ...key([3, 0.35, 0], [0, 1.8, 0]), words: 'You' }],
        ),
        title: 'It checks that you can still log in.',
        label: 'You stand in the door.',
      },
    ],
  },
  {
    title: 'Report',
    says: 'Only you can decide to live with a risk.',
    cards: [
      {
        scene: one('key', 'lock', { badge: 'pass' }),
        title: 'Fixed',
        label: 'A lock with a check mark.',
        text: 'Guessed passwords',
      },
      {
        scene: one('plain', 'offline', { agent: 'fix it?' }),
        title: 'Proposed',
        label: 'The agent asks: fix it?',
        text: 'Lost orders',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.5, 1.5, 1.5], look: 'dark', words: 'v1.2' }], {
          things: [{ at: [0.6, 0.8, 1.9], kind: 'you', words: 'fine', step: 6 }],
        }),
        title: 'Accepted by you',
        label: 'You say that version 1.2 is fine.',
        text: 'The old library',
      },
    ],
  },
];

const FIXES = ['Note', 'Flag', 'Script', 'Test'];

const COMMANDS = [
  ['Run', 'npm start'],
  ['Use', ''],
  ['Check', 'npm test'],
  ['Reproduce', ''],
  ['Diagnose', 'app.log'],
  ['Oracle', 'accept/'],
] as const;

/** The commands of one project. */
const setUpChecks: readonly Part[] = [
  {
    title: 'Set up checks',
    says: 'A check takes eight seconds. Guessing took two hours.',
    scene: {
      blocks: [
        ...group([3, 3, 3], (x, y, z) => ({
          look: 'dark',
          sign: 'question',
          from: [0, 0, 0.8],
          step: (x + y + z) * 2,
        })),
        { ...key([4.6, 0.8, 0], [0, 0, 1.2], [1.3, 1.3, 1.3]), sign: 'check' },
      ],
      floors: [[-0.5, -0.5, 7.4, 5.2]],
      labels: [
        { at: [1.5, 3.9, 0], text: '2 hours' },
        { at: [5.3, 3.1, 0], text: '8 seconds' },
      ],
    },
    label: 'A large dark cube for two hours, and one green block for eight seconds.',
  },
  {
    title: 'Find the gaps',
    says: 'It runs every command it safely can. What has none is a gap.',
    scene: {
      blocks: COMMANDS.map(([, command], index): Block => ({
        at: [0, 0, (5 - index) * 0.86],
        size: [4, 1.1, 0.82],
        ...(command === '' ? { look: 'open' } : { words: command, isCode: true }),
        from: [0, 0, 0.8],
        step: (5 - index) * 3,
      })),
      labels: COMMANDS.map(([text], index) => ({
        at: [4.3, 0, (5 - index) * 0.86 + 0.1],
        text,
        isBeside: true,
      })),
    },
    label: 'A wall of six rows, one for each command. The rows for Use and Reproduce are empty.',
  },
  {
    title: 'Close the largest',
    says: 'If a note does the job, it doesn’t write a script.',
    scene: {
      blocks: [0.4, 1, 1.7, 2.5].map((height, index): Block => ({
        at: [index * 1.7, 0, 0],
        size: [1.3, 1.3, height],
        look: index === 0 ? 'key' : 'plain',
        from: [0, 0, 0.7],
        step: index * 4,
      })),
      floors: [[-0.5, -0.5, 7.4, 3.8]],
      labels: FIXES.map((text, index) => ({ at: [index * 1.7 + 0.65, 2.3, 0], text })),
      things: [{ at: [0.65, 0.65, 0.95], kind: 'pass', step: 18 }],
    },
    label: 'Four blocks that get higher: a note, a flag, a script and a test. The note is green.',
  },
  {
    title: 'Prove each command',
    cards: [
      {
        scene: terminal(['$ npm test', '1 failed'], 'fail'),
        title: 'Break the code and the check fails.',
        label: 'npm test: 1 failed.',
      },
      {
        scene: terminal(['$ npm test', '12 passed'], 'pass'),
        title: 'Put it back and the check passes.',
        label: 'npm test: 12 passed.',
      },
    ],
  },
  {
    title: 'The map',
    says: 'The commands go in AGENTS.md, where the next agent finds them.',
    scene: {
      blocks: [
        {
          at: [0, 0, 0],
          size: [5.6, 0.35, 3.6],
          look: 'key',
          words: ['AGENTS.md', '- npm start', '- npm test', '- logs/app.log'],
          isCode: true,
        },
        ...[0.3, 2.3, 4.3].map((x, index) =>
          agent([x, 2.4, 0], { from: [0, 1, 0], step: 4 + index * 4 }),
        ),
      ],
      floors: [[-0.5, -0.5, 6.7, 4.6]],
    },
    label: 'A green sheet named AGENTS.md with three commands. Three agents look at it.',
  },
  {
    title: 'Report',
    says: 'It ends with one of these.',
    cards: [
      {
        scene: one('plain', 'check'),
        title: 'Sufficient',
        text: 'The checks were fine, so nothing changed.',
      },
      {
        scene: one('key', 'plus'),
        title: 'Improved',
        text: 'It added commands and ran each one.',
      },
      {
        scene: one('open', 'question'),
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
