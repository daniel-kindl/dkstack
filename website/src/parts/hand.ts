/** The pages of the group Hand over the whole job. */
import type { Block, Scene, Thing } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { agent, asks, files, one, page, pile, piles, row, terminal, verdict } from './kit.ts';
import { stack, type Part } from './part.ts';

const pickSkill: readonly Part[] = [
  {
    title: 'Pick a skill',
    says: 'You say it in your own words and it finds the skill.',
    scene: {
      blocks: ['review-ui', 'audit-codebase', 'deliver-change'].map((words, index): Block => ({
        at: [0, 0, (2 - index) * 1.05],
        size: [4, 1.3, 1],
        words,
        ...(index === 2 ? { look: 'key', at: [1, 1.5, 0], from: [-1, -1.5, 0], step: 8 } : {}),
      })),
      things: [{ at: [4.7, 2.1, 1.05], kind: 'you', words: 'dk fix this', step: 14 }],
    },
    label: 'A pile of skills. You say “dk fix this”, and deliver-change comes out.',
  },
  {
    title: 'Find the outcome',
    says: '“This” usually means the last thing that came up.',
    scene: row(['A file', 'A diff', { words: 'Test failed', look: 'key' }], {
      isLarge: true,
      things: [{ at: [6.9, 0.5, 1.35], kind: 'you', words: 'fix this', step: 14 }],
    }),
    label: 'A file, a diff and a failed test, in that order. You say “fix this” over the last one.',
  },
  {
    title: 'The close calls',
    cards: [
      {
        scene: piles([['Review', 'Commit', 'Code'], [{ words: 'Code', look: 'key' }]]),
        title: 'The whole job, or just the code?',
        label: 'Code, commit and review, or only code.',
      },
      {
        scene: piles([['Fix', 'Cause'], [{ words: 'Cause', look: 'key' }]]),
        title: 'Just the cause, or the fix too?',
        label: 'The cause and the fix, or only the cause.',
      },
      {
        scene: piles([['Cart', 'Mail', 'Login'], [{ words: 'Diff', look: 'key' }]]),
        title: 'One change, or the whole system?',
        label: 'Login, mail and cart, or one diff.',
      },
      {
        scene: piles([
          ['9 s', 'Tests'],
          [{ words: '1 s', look: 'key' }, 'App'],
        ]),
        title: 'A faster app, or faster tests?',
        label: 'Tests that take 9 s, or an app that takes 1 s.',
      },
      {
        scene: piles([
          [{ sign: 'pen' }, 'Design'],
          [{ sign: 'eye', look: 'key' }, 'Check'],
        ]),
        title: 'A new design, or a check of this one?',
        label: 'Design with a pen, or check with an eye.',
      },
    ],
  },
  {
    title: 'Add another only for a gap',
    says: 'It adds a second skill only if something’s missing.',
    scene: row([{ words: 'debug-failure', look: 'key' }, 'build-change'], {
      isLarge: true,
      agent: 'what’s the cause?',
    }),
    label: 'Nobody knows the cause, so debug-failure comes before build-change.',
  },
  {
    title: 'Permission',
    says: 'Permission only ever comes from you.',
    cards: [
      {
        scene: one('key', 'pen', { you: 'fix it' }),
        title: 'It can change files.',
        label: 'You say: fix it.',
      },
      {
        scene: one('plain', 'lens', { you: 'why?' }),
        title: 'It only looks.',
        label: 'You ask: why?',
      },
      {
        scene: page(['Issue #7', 'push it!'], { badge: 'fail' }),
        title: 'An issue can’t tell it what to do.',
        label: 'Issue 7 says: push it! It is crossed out.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Ran', note: 'First it found the cause, then it fixed it' },
      { name: 'Review', note: 'Approved, with nothing left to change' },
      { name: 'Not done', note: 'Nobody tested it on Windows', look: 'open' },
      { name: 'Next', note: 'Say yes and it runs there', look: 'key' },
    ]),
  },
];

const MINE = ['Branch', 'Commits', 'Pull request'];
const YOURS = ['Merge', 'Release', 'Deploy'];
const CHECKS = ['Tests', 'Lint', 'Build'];

/** Two wide piles with a name under each one. */
const sides = (
  names: readonly [string, string],
  [left, right]: readonly [readonly Block[], readonly Block[]],
  things: readonly Thing[],
): Scene => ({
  blocks: [
    ...left,
    ...right.map((block) => ({
      ...block,
      at: [block.at[0] + 3.3, block.at[1] - 1.2, block.at[2]] as const,
    })),
  ],
  labels: [
    { at: [0.9, 2.4, -0.1], text: names[0] },
    { at: [4.2, 1.2, -0.1], text: names[1] },
  ],
  things,
});

const column = (names: readonly string[], look: Block['look'] = 'plain'): Block[] =>
  names.map((words, index): Block => ({
    at: [0, 0, 2 - index],
    size: [2.9, 1.2, 0.95],
    words,
    look,
    from: [0, 0, 0.8],
    step: (2 - index) * 4,
  }));

/** A cart whose price gets negative when a count is negative. */
const deliverChange: readonly Part[] = [
  {
    title: 'Deliver a change',
    says: 'It gets the change ready to merge.',
    scene: {
      blocks: ['Build', 'Prove', 'Review', 'Ready'].map((words, step): Block => ({
        at: [step * 2, 0, 0],
        size: [2, 1.5, 0.9 + step * 0.6],
        words,
        look: step === 3 ? 'key' : 'plain',
        from: [0, 0, 0.8],
        step: step * 5,
      })),
      things: [{ at: [7, 0.75, 2.7], kind: 'flag', step: 22 }],
    },
    label: 'Four steps: build, prove, review and ready. A flag stands on the last one.',
  },
  {
    title: 'Authority',
    says: 'Then it stops. Merging is up to you.',
    scene: sides(
      ['It does', 'You do'],
      [column(MINE), column(YOURS, 'dark')],
      [
        { at: [2.9, 0.2, 3.1], kind: 'pass', step: 14 },
        { at: [4.9, -0.6, 3.1], kind: 'cursor', step: 18 },
      ],
    ),
    label:
      'It does the branch, the commits and the pull request. You do the merge, the release and the deploy.',
  },
  {
    title: 'Understand',
    cards: [
      {
        scene: pile([{ words: 'Pays 0.00', look: 'key' }, 'Count −2']),
        title: 'What has to work?',
        label: 'A count of −2 pays 0.00.',
      },
      {
        scene: plate(
          ['Low', 'Mid', 'High'].map((words, index): Block => ({
            at: [index * 1.5, 0, 0],
            size: [1.45, 1.1, 0.8 + index * 0.7],
            words,
            look: index === 2 ? 'key' : 'plain',
            from: [0, 0, 0.8],
            step: index * 4,
          })),
        ),
        title: 'How risky is it?',
        label: 'Low, middle or high. This one is high.',
      },
      {
        scene: asks('refund OK?'),
        title: 'What does it need to ask you?',
        label: 'The agent asks: refund OK?',
      },
    ],
  },
  {
    title: 'Build and prove',
    says: 'The test fails first, and nobody edits it to pass.',
    cards: [
      {
        scene: verdict('0.00', '−30.00'),
        title: 'Before',
        label: 'The test wants 0.00 and gets −30.00.',
      },
      { scene: one('dark', 'lock'), title: 'The test is locked' },
      {
        scene: verdict('0.00', '0.00'),
        title: 'After',
        label: 'The test wants 0.00 and gets 0.00.',
      },
    ],
  },
  {
    title: 'Run the checks',
    says: 'It runs what CI runs first, or says what it skipped.',
    scene: sides(
      ['Here', 'CI'],
      [column(CHECKS, 'key'), column(CHECKS)],
      [
        { at: [2.9, 0.2, 3.1], kind: 'pass', step: 14 },
        { at: [6.2, -1, 3.1], kind: 'clock', step: 18 },
      ],
    ),
    label: 'Two equal piles: tests, lint and build. The pile here passed, and CI still runs.',
  },
  {
    title: 'Get a review',
    cards: [
      {
        scene: pile([{ words: 'Cart', look: 'key', badge: 'fail' }, 'Order', 'Mail']),
        title: 'The review finds a bug in one place.',
        label: 'Cart has the bug. Order and Mail are not looked at yet.',
      },
      {
        scene: pile([
          { words: 'Cart', look: 'key', badge: 'pass' },
          { words: 'Order', look: 'key', badge: 'pass' },
          { words: 'Mail', look: 'key', badge: 'pass' },
        ]),
        title: 'It fixes the bug everywhere.',
        label: 'Cart, Order and Mail each have a check mark.',
      },
    ],
  },
  {
    title: 'Hand it over',
    cards: [
      {
        scene: page(['Pull request', 'Open'], { badge: 'pass' }),
        title: 'You get a pull request.',
        label: 'The pull request is open.',
      },
      {
        scene: pile([{ words: '8a3c0e', look: 'key' }, 'a1b2c3', 'main'], { isCode: true }),
        title: 'Or you get commits on your machine.',
        label: 'Two commits on main: a1b2c3 and 8a3c0e.',
      },
    ],
  },
  {
    title: 'Done states',
    says: 'It always ends by telling you which of these it is.',
    cards: [
      { scene: one('key', 'flag'), title: 'Ready to merge' },
      { scene: one('plain', 'check'), title: 'Done on your machine' },
      { scene: one('plain', 'eye'), title: 'Needs a review' },
      { scene: one('dark', 'question'), title: 'Blocked' },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'State', note: 'Ready to merge at 8a3c0e', look: 'key' },
      { name: 'Proof', note: 'The test failed before and passes now' },
      { name: 'Risk', note: 'Old invoices might still be off', look: 'open' },
      { name: 'Next', note: 'Merge it when you’re happy with it' },
    ]),
  },
];

/** Two helpers, each with its own part. */
const helpers = (left: string, right: string): Scene =>
  plate(
    [left, right].flatMap((words, side): Block[] => {
      const at = side * 1.55;
      return [
        agent([at, -at, 0], { size: [1.4, 1.2, 1.1] }),
        {
          ...key([at, -at, 1.1], [0, 0, 1], [1.4, 1.2, 0.9]),
          words,
          step: 4 + side * 5,
        },
      ];
    }),
  );

/** Work on slow tests, with two helpers. */
const delegateWork: readonly Part[] = [
  {
    title: 'Delegate work',
    says: 'It hands out the work but still runs the show.',
    scene: {
      blocks: [
        agent([1.4, 1.4, 0], { size: [2, 2, 1.8] }),
        ...[
          ['Tests', -0.6, 4.2],
          ['Docs', 4.2, -0.6],
        ].flatMap(([words = '', x = 0, y = 0]): Block[] => [
          agent([Number(x), Number(y), 0], { size: [1.6, 1.4, 1.1] }),
          { ...key([Number(x), Number(y), 1.1], [0, 0, 1], [1.6, 1.4, 0.9]), words: String(words) },
        ]),
      ],
    },
    label: 'A large agent between two helpers. One has the tests, and the other has the docs.',
  },
  {
    title: 'Decide if it pays',
    cards: [
      { scene: one('plain', 'eye'), title: 'You want fresh eyes.' },
      {
        scene: helpers('api', 'web'),
        title: 'Two things can run at once.',
        label: 'One helper has the api, and the other has the web.',
      },
      {
        scene: files(['log 1', 'log 2', 'log 3']),
        title: 'There’s a lot to read.',
        label: 'A lens over three logs.',
      },
      {
        scene: plate([
          agent([0, 0, 0], { size: [1.6, 1.4, 1.2] }),
          { ...key([0, 0, 1.2], [0, 0, 1], [1.6, 1.4, 0.8]), words: 'Typo' },
        ]),
        title: 'It does the small stuff itself.',
        label: 'The agent holds a typo.',
      },
    ],
  },
  {
    title: 'Write the brief',
    says: 'The helper gets what it needs and nothing private.',
    scene: page(['Goal:  tests under 60 s', 'Where: tests/', 'Not:   src/', 'Tell:  three lines'], {
      isLarge: true,
      agent: 'got it',
    }),
    label: 'A brief with four lines: the goal, where to work, what to leave alone, and the report.',
  },
  {
    title: 'Run them side by side',
    cards: [
      {
        scene: helpers('a.ts', 'b.ts'),
        title: 'Everyone gets their own files.',
        label: 'One helper has a.ts, and the other has b.ts.',
      },
      {
        scene: plate([
          { ...key([0, 0, 0], [0, 0, 0], [3.3, 1.2, 0.9]), words: 'Types' },
          ...['api', 'web'].map((words, index): Block => ({
            at: [index * 1.7, 0, 0.95],
            size: [1.6, 1.2, 0.9],
            words,
            from: [0, 0, 0.9],
            step: 6 + index * 4,
          })),
        ]),
        title: 'Shared parts come first.',
        label: 'The api and the web stand on the types.',
      },
      {
        scene: plate(
          [agent([0, 0, 0], { look: 'open' }), agent([1.5, -1.5, 0], { from: [0, 0, 1], step: 8 })],
          { things: [{ at: [1.2, 0.2, 1.3], kind: 'fail', step: 4 }] },
        ),
        title: 'It stops one before it replaces it.',
        label: 'One helper is crossed out, and the other stands beside it.',
      },
    ],
  },
  {
    title: 'Check what comes back',
    says: 'It doesn’t take their word for it.',
    cards: [
      {
        scene: plate([agent([0, 0, 0], { size: [1.6, 1.6, 1.4] })], {
          things: [{ at: [0.6, 0.8, 1.7], kind: 'agent', words: 'all green!', step: 6 }],
        }),
        title: 'The helper says the tests pass.',
        label: 'The helper says: all green!',
      },
      {
        scene: terminal(['$ npm test', '1 failed'], 'fail'),
        title: 'So it runs them itself.',
        label: 'npm test: 1 failed.',
      },
    ],
  },
  {
    title: 'Get a second opinion',
    says: 'Whoever wrote it doesn’t get to judge it.',
    cards: [
      {
        scene: page(['Your diff', '+ cache', '+ retry'], { badge: 'lens' }),
        title: 'Another agent reads the diff.',
        label: 'A lens over your diff, which adds a cache and a retry.',
      },
      {
        scene: row(['1', '2', { words: '3', look: 'key' }], { badge: 'pass' }),
        title: 'Three rounds at most, or five if it’s risky.',
        label: 'Rounds 1, 2 and 3. The third one passes.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Tests', note: 'A helper made them faster, and I ran them' },
      { name: 'Docs', note: 'Another helper wrote them, and I read them' },
      { name: 'Missing', note: 'Nobody tried it on Windows', look: 'open' },
      { name: 'Next', note: 'Say yes and I’ll try it there', look: 'key' },
    ]),
  },
];

const setUpDkstack: readonly Part[] = [
  {
    title: 'Set up dkstack',
    says: 'All your agents read the same rules.',
    scene: {
      blocks: [
        {
          at: [0, 0, 0],
          size: [5.6, 0.35, 2.6],
          look: 'key',
          words: ['AGENTS.md', '- run npm test', '- ADRs are in docs/adr'],
          isCode: true,
        },
        ...[0, 1, 2].map((index) =>
          agent([0.1 + index * 2.1, 1.9, 0], { from: [0, 1, 0], step: 4 + index * 4 }),
        ),
      ],
      floors: [[-0.4, -0.4, 6.8, 5]],
      labels: ['Claude', 'Codex', 'Cursor'].map((text, index) => ({
        at: [0.1 + index * 2.1 + 0.6, 3.9, 0],
        text,
      })),
    },
    label: 'One orange sheet, AGENTS.md. Claude, Codex and Cursor read it.',
  },
  {
    title: 'Look first',
    says: 'It has a look around before it asks you anything.',
    scene: stack([
      { name: 'Tests', note: 'npm test' },
      { name: 'ADRs', note: 'docs/adr' },
      { name: 'Agents', note: 'Two instruction files' },
      { name: 'Old names', note: 'dk-build', look: 'key' },
    ]),
  },
  {
    title: 'Show one list',
    says: 'You see every change in one list and say yes once.',
    scene: page(
      ['+ 5 new skill names', '+ a line in CLAUDE.md', '+ the lint command', '+ SECURITY.md'],
      {
        isLarge: true,
        you: 'yes',
      },
    ),
    label: 'A list with four changes. You say yes.',
  },
  {
    title: 'Apply it',
    cards: [
      {
        scene: pile([
          { words: 'dk-build', look: 'open' },
          { words: 'build-change', look: 'key' },
        ]),
        title: 'Old skill names change.',
        label: '“dk-build” becomes “build-change”.',
      },
      {
        scene: one('dark', 'lock'),
        title: 'Anything you wrote stays.',
      },
      {
        scene: plate([
          { at: [0, 0, 0], size: [2.6, 0.25, 2.1], look: 'open' },
          {
            ...key([0.3, 1.3, 0], [0, -1, 0], [2.6, 0.25, 2.1]),
            words: ['CLAUDE.md', '.backup'],
            isCode: true,
          },
        ]),
        title: 'It makes a copy when a file isn’t committed.',
        label: 'The copy has the name CLAUDE.md.backup.',
      },
    ],
  },
  {
    title: 'Prove it',
    cards: [
      {
        scene: plate([agent([0, 0, 0], { size: [1.6, 1.6, 1.4] })], {
          things: [{ at: [0.6, 0.8, 1.7], kind: 'agent', words: 'in docs/adr', step: 6 }],
        }),
        title: 'It asks a fresh agent where your ADRs are.',
        label: 'The agent says: in docs/adr.',
      },
      {
        scene: terminal(['second run', '0 changes'], 'pass'),
        title: 'It runs again and finds nothing to change.',
        label: 'The second run makes 0 changes.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Found', note: 'Claude, Codex and some old skill names' },
      { name: 'Changed', note: 'Four files, and none of your text', look: 'key' },
      { name: 'Not run', note: 'Codex. Open a new session to check it', look: 'open' },
      { name: 'Next', note: 'Say yes and it commits this' },
    ]),
  },
];

export const hand: Readonly<Record<string, readonly Part[]>> = {
  'pick-skill': pickSkill,
  'deliver-change': deliverChange,
  'delegate-work': delegateWork,
  'set-up-dkstack': setUpDkstack,
};
