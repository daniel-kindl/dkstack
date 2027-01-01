/** The pages of the group Check and explain. */
import type { Block } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { agent, cube, findings, one, page, pile, row, terminal, verdict } from './kit.ts';
import { stack, type Part } from './part.ts';

/** A change that takes 10% off the price. */
const reviewChange: readonly Part[] = [
  {
    title: 'Review a change',
    says: 'It looks for what this change would break.',
    scene: page(['- pay(price)', '+ off = price * 10%', '+ ends = never', '+ pay(price - off)'], {
      isLarge: true,
      things: [{ at: [4.1, 0.35, 1.15], kind: 'lens', step: 8 }],
    }),
    label: 'A diff that takes 10% off the price. A lens is over the line that says: ends = never.',
  },
  {
    title: 'Pin it',
    cards: [
      {
        scene: pile([
          { words: 'later', look: 'open' },
          { words: 'a1b2c3', look: 'key' },
          { words: 'main' },
        ]),
        title: 'It checks one exact commit.',
        label: 'Commit a1b2c3 on top of main. A later commit stays out.',
      },
      {
        scene: one('key', 'flag', { you: 'until June' }),
        title: 'It checks it against what you asked for.',
        label: 'You asked for: until June.',
      },
    ],
  },
  {
    title: 'Find the defects',
    cards: [
      {
        scene: verdict('June', 'never'),
        title: 'Is it what you asked for?',
        label: 'You said June, and the code says never.',
      },
      {
        scene: page(['AGENTS.md', '- round it', '- test it'], { badge: 'lens' }),
        title: 'Does it follow your rules?',
        label: 'A lens over AGENTS.md: round it, test it.',
      },
      {
        scene: plate([
          { at: [0, 0, 0], size: [4.3, 1.1, 0.9], look: 'key', words: 'off()' },
          ...['Cart', 'Mail', 'Gift'].map((name, index): Block => ({
            at: [index * 1.45, 0, 0.95],
            size: [1.4, 1.1, 0.9],
            words: name,
            from: [0, 0, 0.8],
            step: 4 + index * 4,
          })),
        ]),
        title: 'What else uses this?',
        label: 'Cart, Mail and Gift stand on off().',
      },
      {
        scene: terminal(['$ npm test', 'passed'], 'question'),
        title: 'Can the test fail at all?',
        label: 'npm test passed, with a question mark.',
      },
      {
        scene: pile([
          { words: '= 211', look: 'open' },
          { words: '> 0', look: 'key' },
        ]),
        title: 'Did someone loosen a test?',
        label: 'The test wanted 211. Now it takes all above 0.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.4, 1.1, 1.1], words: 'Cart' },
            { ...key([2.9, 0, 0], [0, 0, 1], [1.6, 1.1, 1.1]), look: 'wrong', words: 'off()' },
          ],
          { things: [{ at: [2.15, 0.55, 0.5], kind: 'fail', step: 8 }] },
        ),
        title: 'Is it actually hooked up?',
        label: 'There is a gap between Cart and off().',
      },
      {
        scene: plate([
          { at: [0, 0, 0], size: [3.4, 0.3, 2.8] },
          { ...key([0.3, 0.3, 0.3], [0, 0.6, 0], [2.8, 0.2, 0.8]), words: 'Pay' },
          { at: [1.5, 0.9, 0.9], size: [2, 0.2, 1.6], look: 'dark', words: 'News' },
        ]),
        title: 'Can people use it?',
        label: 'A news box covers the Pay button.',
      },
    ],
  },
  {
    title: 'Prove each finding',
    says: 'It lists every place with the same bug.',
    scene: row(
      [
        { words: 'Cart', look: 'key', badge: 'fail' },
        { words: 'Mail', look: 'key', badge: 'fail' },
        { words: 'Gift', look: 'key', badge: 'fail' },
        { words: 'Invoice' },
      ],
      { isLarge: true },
    ),
    label: 'Four blocks. Cart, Mail and Gift have the bug, and Invoice does not.',
  },
  {
    title: 'Verify the checks',
    says: 'The log says “done”. The exit code says it failed.',
    scene: page(['$ npm test', '24 tests', 'done', 'exit 1'], {
      isLarge: true,
      look: 'dark',
      badge: 'fail',
    }),
    label: 'A terminal with the lines: npm test, 24 tests, done, exit 1. It has a cross.',
  },
  {
    title: 'Severity',
    says: 'P0 to P2 block the merge. A better name doesn’t.',
    cards: findings(['alert', 'bug', 'clock', 'pen']).map((scene, index) => ({
      scene,
      title: `P${String(index)}`,
      text: ['Data loss', 'Wrong price', 'Breaks soon', 'A better name'][index] ?? '',
    })),
  },
  {
    title: 'Report',
    cards: [
      {
        scene: one('key', 'check'),
        title: 'Approve',
        text: 'Nothing’s in the way and every check is green.',
      },
      {
        scene: one('plain', 'pen'),
        title: 'Request changes',
        text: 'Something has to change, and it says how.',
      },
      {
        scene: one('open', 'question'),
        title: 'Incomplete',
        text: 'It couldn’t check enough. It says what’s missing.',
      },
    ],
  },
  {
    title: 'Review again',
    says: 'The second round only checks the fixes.',
    scene: row(
      [
        { words: 'Cart', look: 'key', badge: 'pass' },
        { words: 'Mail', look: 'key', badge: 'pass' },
        { words: 'Gift', look: 'key', badge: 'pass' },
        { words: 'Invoice' },
      ],
      { isLarge: true },
    ),
    label: 'The same four blocks. Cart, Mail and Gift now have a check mark.',
  },
  {
    title: 'Stay independent',
    says: 'Whoever wrote it can’t approve it.',
    cards: [
      {
        scene: plate([cube([0, 0, 0], { size: [1.6, 1.6, 1.6] })], {
          things: [
            { at: [0.6, 0.8, 1.7], kind: 'agent', words: 'I approve', step: 6 },
            { at: [1.6, 0.3, 0.9], kind: 'out', step: 12 },
          ],
        }),
        title: 'The author',
        label: 'The author says: I approve. It does not count.',
      },
      {
        scene: plate([agent([0, 0, 0], { size: [1.6, 1.6, 1.4] })], {
          things: [
            { at: [0.6, 0.8, 1.7], kind: 'agent', words: 'I approve', step: 6 },
            { at: [1.6, 0.3, 0.9], kind: 'pass', step: 12 },
          ],
        }),
        title: 'The reviewer',
        label: 'The reviewer says: I approve. It counts.',
      },
    ],
  },
];

/** A command whose option has a new name. */
const updateDocs: readonly Part[] = [
  {
    title: 'Update the docs',
    says: 'The docs tell people the right thing again.',
    scene: {
      blocks: [
        {
          at: [0, 0, 0],
          size: [3.6, 0.35, 2.4],
          words: ['README', '$ top --out', 'no such option'],
          isCode: true,
        },
        {
          at: [4.2, 0, 0],
          size: [3.6, 0.35, 2.4],
          words: ['README', '$ top --output', 'top.csv'],
          isCode: true,
          look: 'key',
          from: [0, 0, 1],
          step: 8,
        },
      ],
      things: [
        { at: [3.6, 0.1, 2.5], kind: 'fail', step: 4 },
        { at: [7.8, 0.1, 2.5], kind: 'pass', step: 14 },
      ],
    },
    label: 'Two versions of a README. The option --out fails, and --output works.',
  },
  {
    title: 'Find what is wrong',
    says: 'It searches the whole project for the old name.',
    scene: {
      blocks: ['License', 'Template', 'Example', 'Guide', 'README'].map((name, index): Block => ({
        at: [index * 0.5, index * 1.15, 0],
        size: [2.6, 0.3, 2],
        words: [name, index === 0 ? '' : '--out'],
        isCode: true,
        look: index === 0 ? 'plain' : 'key',
        from: [0, 0, 0.8],
        step: index * 3,
      })),
      things: [{ at: [4.1, 4.9, 0.5], kind: 'lens', step: 18 }],
    },
    label: 'Five files. Four of them have the old name --out, and a lens is over the last one.',
  },
  {
    title: 'Fix it',
    cards: [
      {
        scene: pile([
          { words: '--out', look: 'open' },
          { words: '--output', look: 'key' },
        ]),
        title: 'The wrong line goes.',
        label: '“--out” goes, and “--output” stays.',
      },
      {
        scene: pile([{ words: '50 rows', look: 'key' }, 'Guide'], { badge: 'pass' }),
        title: 'Each fact lives in one place.',
        label: 'The 50 rows are only in the guide.',
      },
      {
        scene: one('open', undefined, { words: 'PDF', agent: 'planned' }),
        title: 'Planned features say so.',
        label: 'PDF is only an outline that says: planned.',
      },
      {
        scene: page(['CHANGELOG', '1.0 --out', '2.0 --output'], { look: 'dark' }),
        title: 'The changelog stays as it was.',
        label: 'The changelog has “--out” for 1.0 and “--output” for 2.0.',
      },
      {
        scene: pile(['Docs 50', 'Test 50', { words: 'Code 5', look: 'key', badge: 'question' }]),
        title: 'If they disagree, it finds out which is right.',
        label: 'The docs and the test say 50. The code says 5.',
      },
    ],
  },
  {
    title: 'Follow it',
    says: 'It follows the steps itself and finds the missing one.',
    scene: row(['Copy', { words: 'Sample', look: 'open', badge: 'question' }, 'Run', 'Read'], {
      isLarge: true,
    }),
    label: 'Four steps in a row: Copy, Sample, Run and Read. Sample is missing.',
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Changed', note: 'Four pages use the new name', look: 'key' },
      { name: 'Followed', note: 'The whole README, step by step' },
      { name: 'Not run', note: 'Windows. Someone should try it there', look: 'open' },
      { name: 'Next', note: 'Say yes and the code gets 50 too' },
    ]),
  },
];

/** A message about an import that got faster. */
const writeClearly: readonly Part[] = [
  {
    title: 'Write clearly',
    says: 'It keeps the part people need.',
    cards: [
      {
        scene: pile([{ words: 'It’s faster', look: 'key' }, 'How', 'Thanks']),
        title: 'Start with the point.',
        label: '“It’s faster” is on top of how and thanks.',
      },
      {
        scene: pile(['It’s faster', { words: 'Big files fail', look: 'key' }]),
        title: 'Leave the bad news in.',
        label: '“Big files fail” stays under “It’s faster”.',
      },
      {
        scene: pile([
          { words: 'Tried a cache', look: 'open' },
          { words: 'Cut it to 41 s', look: 'key' },
        ]),
        title: 'Say what came out of it.',
        label: '“Tried a cache” becomes “Cut it to 41 s”.',
      },
      {
        scene: pile([
          { words: 'utilize', look: 'open' },
          { words: 'use', look: 'key' },
        ]),
        title: 'Use plain words.',
        label: '“utilize” becomes “use”.',
      },
      {
        scene: one('key', 'question', { agent: 'ship? I would' }),
        title: 'Ask one thing and say what you’d do.',
        label: 'The message says: ship? I would.',
      },
      {
        scene: pile([
          { words: '41 s', look: 'key' },
          { words: '41 s', look: 'open' },
          { words: '41 s', look: 'open' },
        ]),
        title: 'Say it once.',
        label: '“41 s” stays once, and two copies go.',
      },
    ],
  },
  {
    title: 'Edit, shorten or review a text',
    cards: [
      {
        scene: one('plain', 'pen', { you: 'well, it works!' }),
        title: 'It still sounds like you.',
        label: 'You wrote: well, it works!',
      },
      {
        scene: verdict('Back at 3', 'Back at 3'),
        title: 'If it’s clear, it stays as it is.',
        label: '“Back at 3” stays “Back at 3”.',
      },
      {
        scene: pile([
          { words: 'Seamless!', look: 'open' },
          { words: 'Faster', look: 'key' },
        ]),
        title: 'The robot phrases go.',
        label: '“Seamless!” becomes “Faster”.',
      },
      {
        scene: page(['Ship now', 'or wait?'], { agent: 'I’d ship' }),
        title: 'It keeps its opinion out of your text.',
        label: 'Your text asks: ship now or wait? The agent says “I’d ship” beside it, not in it.',
      },
    ],
  },
  {
    title: 'Read it once more',
    says: 'It looks up every number.',
    scene: {
      blocks: [
        {
          ...key([0, 0, 0], [0, 0, 1], [3.7, 0.35, 2]),
          look: 'wrong',
          words: ['The import', 'takes 14 s'],
          isCode: true,
        },
        {
          at: [4.3, 0, 0],
          size: [3.7, 0.35, 2],
          look: 'dark',
          words: ['timings.log', 'after: 41 s'],
          isCode: true,
        },
      ],
      things: [
        { at: [3.7, 0.1, 2.1], kind: 'fail', step: 14 },
        { at: [7.2, 0.35, 0.5], kind: 'lens', step: 8 },
      ],
    },
    label: 'The text says 14 s. The log says 41 s, with a lens over it.',
  },
  {
    title: 'Other rules',
    cards: [
      {
        scene: page(['20 words', 'one idea'], { badge: 'pass' }),
        title: 'Strict technical English, if you need it.',
        label: 'Twenty words, one idea.',
      },
      {
        scene: page(['wait(2)', '// bank closed'], { look: 'dark', badge: 'lens' }),
        title: 'Code comments say why.',
        label: 'After wait(2), the comment says: bank closed.',
      },
    ],
  },
];

/** A pull request that limits the retries of an upload. */
const writePr: readonly Part[] = [
  {
    title: 'Write a pull request',
    says: 'The label matches what’s in the box.',
    scene: {
      blocks: [
        {
          ...key([0, 0, 0], [0, 0, 0], [6.4, 2.2, 1.3]),
          words: 'fix: limit retries to three',
        },
        {
          at: [0.4, 0.5, 1.3],
          size: [2.7, 1.2, 1.1],
          words: 'Retry limit',
          from: [0, 0, 1],
          step: 4,
        },
        { at: [3.4, 0.5, 1.3], size: [2.4, 1.2, 1.1], words: 'Its test', from: [0, 0, 1], step: 9 },
      ],
    },
    label:
      'A box with the label “fix: limit retries to three”. It holds the retry limit and its test.',
  },
  {
    title: 'Look inside',
    says: 'Changes that don’t belong stay out.',
    scene: {
      blocks: [
        ...['Its test', 'Retry limit'].map((words, index): Block => ({
          at: [0, 0, index],
          size: [2.7, 1.2, 0.95],
          words,
          look: 'key',
          from: [0, 0, 0.8],
          step: index * 4,
        })),
        ...['notes.txt', 'New logo'].map((words, index): Block => ({
          at: [3.6, 0, index],
          size: [2.7, 1.2, 0.95],
          words,
          look: 'open',
        })),
      ],
      things: [
        { at: [2.7, 0.2, 2.1], kind: 'pass', step: 10 },
        { at: [6.3, 0.2, 2.1], kind: 'out', step: 14 },
      ],
    },
    label: 'The retry limit and its test go in. A new logo and notes.txt stay out.',
  },
  {
    title: 'Write it',
    says: 'Short sections, and only the ones it needs.',
    scene: stack([
      { name: 'What', note: 'Three retries, then stop', look: 'key' },
      { name: 'Why', note: 'Uploads never gave up' },
      { name: 'Proof', note: 'A test that failed before' },
      { name: 'Docs', note: 'No page names it' },
      { name: 'Risk', note: 'Low. One revert undoes it' },
    ]),
  },
  {
    title: 'Prove it',
    says: 'It only says “passed” if it saw it pass.',
    scene: pile(
      [
        { words: 'Tests', badge: 'pass' },
        { words: 'Lint', look: 'key', badge: 'fail' },
        { words: 'A real upload', look: 'open', badge: 'question' },
      ],
      { isLarge: true },
    ),
    label: 'Three checks. The tests passed, lint failed, and a real upload did not run.',
  },
  {
    title: 'Before it is public',
    cards: [
      {
        scene: pile([
          'upload ok',
          { words: 'key=9f3a', look: 'dark', badge: 'out' },
          { words: 'anna@home', look: 'dark', badge: 'out' },
        ]),
        title: 'Nothing private gets out.',
        label: '“upload ok” stays. A key and an address are crossed out.',
      },
      {
        scene: pile(
          [
            { words: 'Message', look: 'open' },
            { words: 'Limit', badge: 'pass' },
          ],
          {
            agent: 'part of #12',
          },
        ),
        title: 'It only closes issues that are done.',
        label: 'Limit is done. Message is only part of #12.',
      },
      {
        scene: one('open', 'pen', { agent: 'draft' }),
        title: 'Unfinished work opens as a draft.',
        label: 'An outline that says: draft.',
      },
    ],
  },
  {
    title: 'Report',
    scene: stack([
      { name: 'Title', note: 'fix: limit retries to three', look: 'key' },
      { name: 'State', note: 'It’s only on your machine for now' },
      { name: 'Not run', note: 'A real upload. Try one before you merge', look: 'open' },
      { name: 'Next', note: 'Say yes and it fixes lint, then pushes' },
    ]),
  },
];

export const check: Readonly<Record<string, readonly Part[]>> = {
  'review-change': reviewChange,
  'update-docs': updateDocs,
  'write-clearly': writeClearly,
  'write-pr': writePr,
};
