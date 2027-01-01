/** The pages of the group Decide. */
import { group, type Block } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { agent, asks, files, one, ruledOut, terminal } from './kit.ts';
import { stack, type Part } from './part.ts';

const clarifyIdea: readonly Part[] = [
  {
    title: 'Clarify an idea',
    cards: [
      {
        scene: files(['notes', 'docs', 'README']),
        title: 'It looks up the facts itself.',
      },
      {
        scene: asks('Phone or cloud?'),
        title: 'You only get asked what’s yours to decide.',
      },
    ],
  },
  {
    title: 'Rounds',
    says: 'It keeps asking until there’s nothing left to settle.',
    cards: [
      {
        scene: plate(
          [
            { ...key([0, 0, 0], [0, 0, 1], [1.3, 1.3, 1.3]), sign: 'question' },
            ...[1, 2].map((later): Block => ({
              at: [later * 1.5, 0, 0],
              size: [1.3, 1.3, 1.3],
              look: 'dark',
              sign: 'lock',
            })),
          ],
          { unit: 33 },
        ),
        title: 'It only asks what you can answer now.',
      },
      {
        scene: plate(
          [
            ...[0, 1].map((settled): Block => ({
              at: [settled * 1.3, 0, 0],
              size: [1.3, 1.3, 1.3],
              sign: 'check',
            })),
            { ...key([2.6, 0, 0], [0, 0, 1], [1.3, 1.3, 1.3]), sign: 'question' },
          ],
          { unit: 33 },
        ),
        title: 'It starts with what you’ve already settled.',
      },
      {
        scene: plate(
          [2, 1.5, 1.1, 0.8].map((size, index): Block => ({
            at: [index * 1.35, 0, 0],
            size: [1.25, 1.1, size],
            look: 'key',
            words: String(index + 1),
            from: [0, 0, 0.8],
            step: index * 4,
          })),
          { unit: 30 },
        ),
        title: 'Four questions at most, biggest first.',
      },
      {
        scene: plate(
          [
            { ...key([0, 0, 0], [0, 0, 1], [1.5, 1.5, 1.5]), words: 'A' },
            { at: [1.7, -1.7, 0], size: [1.5, 1.5, 1.5], words: 'B' },
          ],
          { unit: 32, things: [{ at: [0.5, 0.8, 1.9], kind: 'you', words: 'yes', step: 10 }] },
        ),
        title: 'Say yes and you get what it suggests.',
        text: 'It tells you the alternative too.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [2.2, 1, 1], words: 'No login', from: [0, 0, 0.8], step: 2 },
            { at: [1.6, -1.6, 0], size: [2.2, 1, 1], words: 'Share', from: [0, 0, 0.8], step: 6 },
          ],
          { unit: 35, things: [{ at: [2.1, 0, 1.3], kind: 'fail', step: 12 }] },
        ),
        title: 'It speaks up when two answers clash.',
      },
    ],
  },
  {
    title: 'Done',
    says: 'Every question ends up as one of these. Then you check the summary.',
    cards: [
      {
        scene: one('plain', 'lens'),
        title: 'A fact it found',
      },
      {
        scene: one('key', 'check', [{ at: [0.7, 0.9, 2.1], kind: 'you', words: 'this', step: 6 }]),
        title: 'A decision you made',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.7, 1.7, 1.7], look: 'dark' }], {
          unit: 38,
          things: [{ at: [0.7, 0.9, 2.1], kind: 'agent', words: 'probably', step: 6 }],
        }),
        title: 'An assumption',
        text: 'Easy to change later.',
      },
      { scene: ruledOut(), title: 'Out of scope' },
    ],
  },
  {
    title: 'Output',
    says: 'Take it into the spec, the plan or the architecture.',
    scene: stack([
      { name: 'Decisions', note: 'Notes stay on the phone', look: 'key' },
      { name: 'Terms', note: 'A note is text with a date' },
      { name: 'Assumptions', note: 'One person per phone', look: 'dark' },
      { name: 'Out of scope', note: 'Sharing notes', look: 'open' },
    ]),
    label: 'A stack with four layers: decisions, terms, assumptions, and what is out of scope.',
  },
];

/** A building that two agents make from one specification. */
const building = (x: number, y: number, step: number): Block[] =>
  group([2, 2, 2], (a, b, c) =>
    c === 1 && a + b > 0
      ? undefined
      : { at: [x + a, y + b, c], from: [0, 0, 0.8], step: step + (a + b + c) * 2 },
  );

const writeSpec: readonly Part[] = [
  {
    title: 'Write a specification',
    says: 'Two agents could build from it and end up with the same thing.',
    scene: {
      unit: 40,
      blocks: [
        { at: [0, 0, 0], size: [2.2, 2.2, 0.3], look: 'key' },
        ...building(3.6, 0.1, 6),
        ...building(0.1, 3.6, 6),
        agent([6.2, 1.2, 0], { step: 2, from: [0.8, 0, 0] }),
        agent([0.4, 6.2, 0], { step: 2, from: [0, 0.8, 0] }),
      ],
      floors: [
        [-0.4, -0.4, 3, 3],
        [3.2, -0.3, 4.3, 2.8],
        [-0.3, 3.2, 2.8, 4.3],
      ],
    },
    label: 'Two agents, each with an equal building, and one orange sheet between them.',
  },
  {
    title: 'Questions first',
    cards: [
      {
        scene: files(['issue', 'code', 'README']),
        title: 'It looks up what it can.',
      },
      {
        scene: asks('Which columns?'),
        title: 'It asks you about the rest.',
      },
      {
        scene: plate([agent([0, 0, 0], { size: [1.6, 1.6, 1.4] })], {
          unit: 38,
          things: [{ at: [1.6, 0.2, 2.1], kind: 'clock', step: 6 }],
        }),
        title: 'If only you know, it waits for you.',
      },
    ],
  },
  {
    title: 'Draft',
    cards: [
      {
        scene: plate(
          ['R1', 'R2', 'R3'].flatMap((name, index): Block[] => [
            { at: [index * 1.35, 0, 0], size: [1.25, 1.1, 1], words: name },
            {
              ...key([index * 1.35, 0, 1], [0, 0, 1], [1.25, 1.1, 0.75]),
              sign: 'check',
              step: 3 + index * 4,
            },
          ]),
          { unit: 34 },
        ),
        title: 'Every requirement says how to check it.',
      },
      {
        scene: plate(
          group([4, 4, 1], (x, y) => ({
            at: [x, y, 0],
            size: [1, 1, y === 2 ? 0.7 : 0.35],
            look: y === 2 ? 'key' : 'plain',
            ...(y === 2 ? { from: [0, 0, 0.8] as const, step: 3 + x * 3 } : {}),
          })),
          { unit: 29, things: [{ at: [3.5, 2.5, 0.7], kind: 'flag', step: 16 }] },
        ),
        title: 'It marks the one path that has to work.',
        text: 'Say, from signing up to the first order.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [2.2, 2.2, 1.7], sign: 'lock', look: 'dark' }], {
          unit: 34,
          things: [{ at: [1, 1.1, 2], kind: 'you', words: '12 rows, good', step: 8 }],
        }),
        title: 'You can check it without reading the code.',
      },
    ],
  },
  {
    title: 'Review and approval',
    cards: [
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [2.6, 0.3, 2.3], words: ['Spec', 'R1', 'R2'], isCode: true },
            agent([2.9, 0.5, 0], { size: [1.2, 1.2, 1.1], from: [1, 0, 0], step: 4 }),
          ],
          { unit: 35, things: [{ at: [2.1, 0.3, 1], kind: 'lens', step: 10 }] },
        ),
        title: 'Another agent reviews it.',
      },
      {
        scene: plate(
          [1, 2, 3].map((round): Block => ({
            at: [round * 1.3, 0, 0],
            size: [1.25, 1.3, 1.1],
            words: String(round),
            look: round === 3 ? 'key' : 'plain',
            from: [0, 0, 0.8],
            step: round * 4,
          })),
          { unit: 34, things: [{ at: [4.9, 0.3, 1.5], kind: 'pass', step: 18 }] },
        ),
        title: 'Three rounds at most, or five if it’s risky.',
      },
      {
        scene: plate([{ ...key([0, 0, 0], [0, 0, 0.5], [2.4, 1.2, 1.2]), words: 'Spec' }], {
          unit: 38,
          things: [{ at: [0.9, 0.5, 1.5], kind: 'you', words: 'approved', step: 8 }],
        }),
        title: 'Nobody but you can approve it.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'The spec always says where it stands.',
    cards: [
      {
        scene: one('plain', 'pen'),
        title: 'Draft',
        text: 'Nobody has reviewed it yet.',
      },
      {
        scene: one('dark', 'question'),
        title: 'Blocked',
        text: 'It needs an answer from you.',
      },
      {
        scene: one('plain', 'eye'),
        title: 'Reviewed',
        text: 'It needs your OK.',
      },
      {
        scene: one('key', 'check'),
        title: 'Approved',
        text: 'You said yes to this version.',
      },
    ],
  },
];

const LAYERS = ['Data', 'Logic', 'Screen'];
/** The example is the plan of a small app for notes. */
const SLICES = ['Add a note', 'Edit a note', 'Find a note', 'Share a note'];

const planSlices: readonly Part[] = [
  {
    title: 'Plan slices',
    says: 'Each slice goes through every layer, so you can run it on its own.',
    scene: {
      unit: 44,
      blocks: SLICES.flatMap((_slice, slice) =>
        LAYERS.map((_layer, layer): Block => ({
          at: [slice * 1.5, 0, layer * 0.8],
          size: [0.8, 2.6, 0.8],
          look: slice === 0 ? 'key' : 'plain',
          from: [-slice * 0.7, 0, 0],
          step: 4,
        })),
      ),
      floors: [[-0.5, -0.5, 6.3, 3.6]],
      labels: LAYERS.map((text, layer) => ({
        at: [0, 4.1, layer * 0.8 + 0.5],
        text,
      })),
    },
    label: 'A block of data, logic and screen, cut into four slices through all three layers.',
  },
  {
    title: 'Questions first',
    cards: [
      {
        scene: files(['tests', 'code', 'README']),
        title: 'It reads your project first.',
      },
      {
        scene: asks('Edit or add first?'),
        title: 'It asks you what would change the plan.',
      },
      {
        scene: plate(
          [0, 1, 2].map((index): Block => ({
            at: [index * 1.3, -index * 1.3, 0],
            size: [1.25, 1.25, 1.25],
            look: index === 0 ? 'key' : 'open',
            ...(index === 0 ? { sign: 'question', from: [0, 0, 1] } : {}),
          })),
          { unit: 29 },
        ),
        title: 'If nobody knows yet, the first slice finds out.',
      },
    ],
  },
  {
    title: 'Slices',
    cards: [
      {
        scene: plate(
          [0, 1, 2].flatMap((layer): Block[] => [
            { at: [0, 0, layer * 0.8], size: [1.2, 2.4, 0.8], look: 'open' },
            key([1.2, 0, layer * 0.8], [0.9, 0, 0], [0.3, 2.4, 0.8]),
          ]),
          { unit: 34 },
        ),
        title: 'Start with one thin path that works.',
      },
      {
        scene: plate(
          [1.9, 1.4, 0.95, 0.5].map((size, index): Block => ({
            at: [index * 1.3, 0, 0],
            size: [1.1, 1, size],
            look: index === 0 ? 'key' : 'plain',
            ...(index === 0 ? { sign: 'alert' } : {}),
            from: [0, 0, 0.8],
            step: index * 4,
          })),
          { unit: 31 },
        ),
        title: 'Try the riskiest guess early.',
      },
      {
        scene: plate(
          ['Add', 'Edit', 'Find'].map((name, index): Block => ({
            at: [0, index * 1.35, 0],
            size: [2.4, 0.8, 2.7 - index],
            words: index === 0 ? [name, ''] : name,
            look: 'plain',
            from: [0, 0, 0.8],
            step: index * 4,
          })),
          { unit: 30, things: [{ at: [2.4, 0.2, 2.9], kind: 'pass', step: 14 }] },
        ),
        title: 'Everything you asked for has a slice.',
      },
      {
        scene: plate(
          [
            ...group([1, 3, 3], (x, y, z) => ({
              at: [x + 2.6, y * 0.75, z * 0.65],
              size: [0.75, 0.75, 0.65],
              look: 'key',
            })),
            { at: [1.3, 0, 0], size: [0.75, 2.25, 1.95] },
            { at: [0, 0, 0], size: [0.75, 2.25, 1.95] },
          ],
          { unit: 31 },
        ),
        title: 'Only the next slice gets a detailed plan.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'Another agent can pick it up without asking you.',
    cards: [
      {
        scene: stack([
          { name: 'Goal', note: 'All notes in one place' },
          { name: 'Criteria', note: 'Notes survive a restart' },
          { name: 'Decisions', note: 'One user, no account' },
          { name: 'Risks', note: 'A full disk loses a note' },
        ]),
        title: 'What you’re building',
      },
      {
        scene: stack(
          SLICES.map((name, index) =>
            index === 0
              ? { name, note: 'Next: add, restart, read', look: 'key' }
              : { name, note: 'Later' },
          ),
        ),
        title: 'The order you build it in',
      },
    ],
  },
];

const chooseArchitecture: readonly Part[] = [
  {
    title: 'Choose the architecture',
    says: 'It tells you which one it would pick and why. The call is yours.',
    scene: {
      unit: 42,
      blocks: [
        ...[0, 1, 2].map((z): Block => ({ at: [0, 0.5, z], from: [0, 0, 0.7], step: z * 2 })),
        ...group([2, 2, 1], (x, y) => ({
          ...key([x + 2.6, y, 0], [0, 0, 1]),
          step: 10,
        })),
        ...[
          [6.2, 0, 0],
          [7.2, 0, 0],
          [6.2, 1, 0],
          [6.2, 0, 1],
        ].map(([x = 0, y = 0, z = 0]): Block => ({
          at: [x, y, z],
          from: [0, 0, 0.7],
          step: 5 + z * 2,
        })),
      ],
      floors: [[-0.5, -0.5, 9.2, 3.9]],
      things: [{ at: [3.6, 1, 1.5], kind: 'pass', step: 16 }],
      labels: ['A', 'B', 'C'].map((text, index) => ({
        at: [[0.5, 3.6, 7.1][index] ?? 0, 2.8, 0],
        text,
      })),
    },
    label: 'Three buildings, A, B and C, from the same number of blocks. B is orange.',
  },
  {
    title: 'Options',
    cards: [
      {
        scene: asks('How many users?'),
        title: 'It asks what only you know.',
      },
      {
        scene: terminal(['$ load test', '200 a day'], 'pass'),
        title: 'It tests the guess that would decide it.',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.8, 1.8, 1.3], look: 'dark' }], {
          unit: 36,
          things: [
            { at: [1.8, 1.8, 0.8], kind: 'fail', step: 10 },
            { at: [0.4, 1, 1.6], kind: 'you', words: 'we always use it', step: 6 },
          ],
        }),
        title: '“We always use this” isn’t a reason.',
      },
    ],
  },
  {
    title: 'Simplest first',
    cards: [
      {
        scene: plate([{ ...key([0, 0, 0], [0, 0, 1], [1.9, 1.9, 1.6]), words: 'App' }], {
          unit: 36,
        }),
        title: 'Start with one thing to deploy.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.9, 1.6, 1.5], words: 'App' },
            { at: [1.9, 0.65, 0.4], size: [0.8, 0.3, 0.3], look: 'dark' },
            { ...key([2.7, 0.2, 0], [1, 0, 0], [1.4, 1.2, 1.1]), words: 'Mail' },
          ],
          { unit: 33, things: [{ at: [3.1, 0.4, 1.5], kind: 'you', words: 'too slow', step: 12 }] },
        ),
        title: 'Split it once you can say why.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'If you agree, just say yes.',
    scene: stack([
      { name: 'Recommendation', note: 'One app, split into modules', look: 'key' },
      { name: 'Options', note: 'What each one costs you' },
      { name: 'Facts', note: '200 users a day' },
      { name: 'Assumptions', note: 'No second team this year', look: 'dark' },
      { name: 'Risks', note: 'A slow report blocks the app', look: 'open' },
    ]),
    label:
      'A stack with five layers: the recommendation, the options, the facts, the assumptions and the risks.',
  },
];

const auditCodebase: readonly Part[] = [
  {
    title: 'Audit a codebase',
    says: 'It only reads. Your code stays exactly as it is.',
    scene: {
      unit: 40,
      blocks: group([4, 4, 3], (x, y, z) =>
        ['3 1 1', '1 3 2', '0 3 0', '3 3 0'].includes(`${String(x)} ${String(y)} ${String(z)}`)
          ? { look: 'key' }
          : {},
      ),
      floors: [[-0.6, -0.6, 5.4, 5.4]],
      things: [{ at: [4, 1.5, 1.5], kind: 'lens', step: 8 }],
    },
    label: 'A large block of grey parts. Four of the parts are orange.',
  },
  {
    title: 'Look',
    cards: [
      {
        scene: plate(
          [
            {
              at: [0, 0, 0],
              size: [3, 0.3, 2.6],
              words: ['Scope', '- login', '- invoices'],
              isCode: true,
            },
          ],
          { unit: 38 },
        ),
        title: 'It writes down what it will look at.',
      },
      {
        scene: plate(
          [1.9, 1.4, 0.95, 0.5].map((size, index): Block => ({
            at: [index * 1.3, 0, 0],
            size: [1.1, 1, size],
            look: index === 0 ? 'key' : 'plain',
            ...(index === 0 ? { sign: 'alert' } : {}),
            from: [0, 0, 0.8],
            step: index * 4,
          })),
          { unit: 31 },
        ),
        title: 'It starts with the biggest risk.',
      },
      {
        scene: files(['tests', 'login.ts', 'line 42']),
        title: 'It goes back to the code to check.',
      },
    ],
  },
  {
    title: 'Findings',
    says: 'If it can’t confirm something, it doesn’t call it a finding.',
    cards: [
      {
        scene: plate([{ ...key([0, 0, 0], [0, 0, 0.7], [2, 2, 2]), sign: 'alert' }], { unit: 39 }),
        title: 'P0',
        text: 'Security holes and lost data',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.6, 1.6, 1.6], sign: 'bug' }], { unit: 39 }),
        title: 'P1',
        text: 'Things that don’t work',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [1.2, 1.2, 1.2], sign: 'question' }], { unit: 39 }),
        title: 'P2',
        text: 'Weak tests',
      },
      {
        scene: plate([{ at: [0, 0, 0], size: [0.8, 0.8, 0.8], sign: 'pen' }], { unit: 39 }),
        title: 'P3',
        text: 'Small stuff',
      },
    ],
  },
  {
    title: 'Report',
    says: 'It also tells you what it couldn’t check, and how you can.',
    scene: stack([
      { name: 'Fix this first', note: 'Anyone can open any invoice', look: 'key' },
      { name: 'Findings', note: 'One P0, two P1, three P2' },
      { name: 'Gaps', note: 'No load test ran', look: 'open' },
    ]),
    label: 'A stack with three layers: what to fix first, the findings and the gaps.',
  },
];

export const decide: Readonly<Record<string, readonly Part[]>> = {
  'clarify-idea': clarifyIdea,
  'write-spec': writeSpec,
  'plan-slices': planSlices,
  'choose-architecture': chooseArchitecture,
  'audit-codebase': auditCodebase,
};
