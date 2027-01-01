/** The pages of the group Decide. */
import { group, type Block, type Scene } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { stack, type Part } from './part.ts';

/** A cube of eight blocks. The function gives the look of a place, or nothing for a plain block. */
const eight = (change: Parameters<typeof group>[1]): Block[] => group([2, 2, 2], change);

/** The last place of the cube of eight, the nearest one. */
const isLast = (x: number, y: number, z: number): boolean => x + y + z === 3;

/** Four blocks that get smaller. */
const falling = (isOneKey: boolean): Scene =>
  plate(
    [1.9, 1.4, 0.95, 0.5].map((size, index) => ({
      at: [index * 1.3, 0, 0],
      size: [1, 1, size],
      look: isOneKey && index > 0 ? 'plain' : 'key',
      from: [0, 0, 0.8],
      step: index * 4,
    })),
    { unit: 31 },
  );

/** The picture of one finding: the more serious, the larger. */
const finding = (size: number, isKey: boolean): Scene =>
  plate(
    [
      {
        at: [-size / 2, -size / 2, 0],
        size: [size, size, size],
        look: isKey ? 'key' : 'plain',
        from: [0, 0, 0.7],
        step: 3,
      },
    ],
    { unit: 40 },
  );

const clarifyIdea: readonly Part[] = [
  {
    title: 'Clarify an idea',
    cards: [
      {
        scene: plate(
          eight((x, y, z) =>
            z === 0 ? { from: [0, 0, 1.2], step: 2 + (x + y) * 3 } : { look: 'open' },
          ),
        ),
        title: 'It finds the facts.',
      },
      {
        scene: plate(eight((x, y, z) => (isLast(x, y, z) ? key([x, y, z]) : {}))),
        title: 'You make the decisions.',
      },
    ],
  },
  {
    title: 'Rounds',
    says: 'Again, until nothing is open.',
    cards: [
      {
        scene: plate([
          key([0, 0, 0]),
          key([1, 0, 0]),
          { at: [0, 0, 1], look: 'open' },
          { at: [1, 0, 1], look: 'open' },
        ]),
        title: 'Ask only what is ready.',
      },
      {
        scene: plate(eight((x, y, z) => (z === 0 ? {} : x + y === 0 ? key([x, y, z]) : undefined))),
        title: 'Start with what is settled.',
      },
      { scene: falling(false), title: 'Four at most, largest first.' },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [3, 1, 0.5] },
            key([1, 0, 0.5]),
            { at: [3.3, 0.6, 0], look: 'dark' },
          ],
          { unit: 34 },
        ),
        title: 'Yes takes the advice.',
        text: 'The other choice has a name.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            { at: [2, 0, 0] },
            { at: [0, 0, 1] },
            { at: [2, 0, 1] },
            key([0.5, 0, 2.35], [0, 0, 0.9], [2, 1, 0.7]),
          ],
          { unit: 34 },
        ),
        title: 'Catch each conflict.',
      },
    ],
  },
  {
    title: 'Done',
    says: 'Each question ends in one of four ways. Then you confirm.',
    cards: [
      {
        scene: plate([{ at: [0, 0, 0], from: [0, 0, 1], step: 2 }], { unit: 44 }),
        title: 'A fact',
      },
      { scene: plate([key([0, 0, 0])], { unit: 44 }), title: 'Your decision' },
      {
        scene: plate([{ at: [0, 0, 0], look: 'dark', from: [0, 0, 1], step: 8 }], { unit: 44 }),
        title: 'An assumption',
        text: 'Easy to reverse.',
      },
      { scene: plate([{ at: [0, 0, 0], look: 'open' }], { unit: 44 }), title: 'Out of scope' },
    ],
  },
  {
    title: 'Output',
    says: 'Ready for the spec, the plan or the architecture.',
    scene: stack([
      { name: 'Decisions', note: 'Notes stay on the phone.', look: 'key' },
      { name: 'Terms', note: 'A note is text with a date.' },
      { name: 'Assumptions', note: 'One user for each phone.', look: 'dark' },
      { name: 'Out of scope', note: 'Sharing a note.', look: 'open' },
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
    says: 'Two agents build the same thing.',
    scene: {
      unit: 40,
      blocks: [
        { at: [0, 0, 0], size: [2.2, 2.2, 0.3], look: 'key' },
        ...building(3.6, 0.1, 6),
        ...building(0.1, 3.6, 6),
      ],
      floors: [
        [-0.4, -0.4, 3, 3],
        [3.2, -0.3, 2.8, 2.8],
        [-0.3, 3.2, 2.8, 2.8],
      ],
    },
    label: 'One orange sheet, and two equal buildings beside it.',
  },
  {
    title: 'Questions first',
    cards: [
      {
        scene: plate(eight((_x, _y, z) => (z === 0 ? {} : { look: 'open' }))),
        title: 'It finds the facts.',
      },
      {
        scene: plate(eight((x, y, z) => (z === 0 ? {} : key([x, y, z])))),
        title: 'You make the decisions.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            { at: [1, 0, 0] },
            { at: [2.3, -0.5, 0], size: [0.25, 2, 1.8], look: 'dark', from: [0, 0, 1], step: 6 },
            { at: [3, 0, 0], look: 'open' },
          ],
          { unit: 34 },
        ),
        title: 'No answer? It stops and asks.',
      },
    ],
  },
  {
    title: 'Draft',
    cards: [
      {
        scene: plate(
          [0, 1, 2].flatMap((rule): Block[] => [
            { at: [rule * 1.4, 0, 0] },
            {
              at: [rule * 1.4 + 0.2, 0.2, 1],
              size: [0.6, 0.6, 0.6],
              look: 'key',
              from: [0, 0, 1],
              step: 3 + rule * 4,
            },
          ]),
          { unit: 33 },
        ),
        title: 'Each rule gets a proof.',
      },
      {
        scene: plate(
          group([4, 4, 1], (x, y) => ({
            at: [x, y, 0],
            size: [1, 1, y === 1 ? 0.8 : 0.35],
            look: y === 1 ? 'key' : 'plain',
            ...(y === 1 ? { from: [0, 0, 0.8] as const, step: 3 + x * 3 } : {}),
          })),
          { unit: 29 },
        ),
        title: 'Name the critical path.',
        text: 'The thinnest way from end to end.',
      },
      {
        scene: plate(
          [{ at: [0, 0, 0], size: [2, 2, 2] }, key([2.9, 0.6, 0.6], [1.2, 0, 0], [1.2, 0.5, 0.5])],
          { unit: 32 },
        ),
        title: 'Check it from outside.',
      },
    ],
  },
  {
    title: 'Review and approval',
    cards: [
      {
        scene: plate(
          [
            ...group([1, 2, 2]),
            key([1.4, -0.4, 0], [-1.3, 0, 0], [0.12, 2.8, 2.5]),
            ...group([1, 2, 2], (x, y, z) => ({ at: [x + 1.9, y, z] })),
          ],
          { unit: 31 },
        ),
        title: 'Another agent reviews it.',
      },
      {
        scene: plate(
          [1, 2, 3].map((round) => ({
            at: [round * 1.15, 0, 0],
            size: [1, 1.6, round * 0.65],
            look: round === 3 ? 'key' : 'plain',
            from: [0, 0, 0.8],
            step: round * 4,
          })),
          { unit: 33 },
        ),
        title: 'Three rounds, or five for high risk.',
      },
      {
        scene: plate(eight((x, y, z) => (isLast(x, y, z) ? key([x, y, z], [0, 0, 1.4]) : {}))),
        title: 'Only you approve.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'It always has one status.',
    cards: [
      {
        scene: plate(eight((_x, _y, z) => (z === 0 ? {} : { look: 'open' }))),
        title: 'Draft',
        text: 'Not reviewed.',
      },
      {
        scene: plate(eight((x, y, z) => (isLast(x, y, z) ? { look: 'dark' } : {}))),
        title: 'Blocked',
        text: 'Waits for your answer.',
      },
      {
        scene: plate(eight((x, y, z) => (isLast(x, y, z) ? { look: 'open' } : {}))),
        title: 'Reviewed',
        text: 'Waits for your OK.',
      },
      {
        scene: plate(eight((x, y, z) => key([x, y, z], [0, 0, 0.6]))),
        title: 'Approved',
        text: 'This exact version.',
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
    says: 'Each slice works alone, from end to end.',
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
        scene: plate(eight((_x, _y, z) => (z === 0 ? {} : { look: 'open' }))),
        title: 'It reads what is there.',
      },
      {
        scene: plate(eight((x, y, z) => (z === 0 ? {} : key([x, y, z])))),
        title: 'You decide what changes the plan.',
      },
      {
        scene: plate(
          [key([0, 1, 0]), { at: [2, 0, 0], look: 'open' }, { at: [2, 2, 0], look: 'open' }],
          { unit: 36 },
        ),
        title: 'Only a test can tell? Test it first.',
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
        title: 'One thin path comes first.',
      },
      { scene: falling(true), title: 'The largest risk comes early.' },
      {
        scene: plate(
          [0, 1, 2].flatMap((slice): Block[] => [
            { at: [slice * 1.3, 0, 0], size: [0.7, 2, 1.4] },
            {
              at: [slice * 1.3 + 0.1, 1.2, 1.4],
              size: [0.5, 0.5, 0.5],
              look: 'key',
              from: [0, 0, 1],
              step: 3 + slice * 4,
            },
          ]),
          { unit: 32 },
        ),
        title: 'Each criterion has a slice.',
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
        title: 'Only the next one has detail.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'Another agent can take it from there.',
    cards: [
      {
        scene: stack([
          { name: 'Goal', note: 'All notes in one place.' },
          { name: 'Criteria', note: 'A note survives a restart.' },
          { name: 'Decisions', note: 'One user. No account.' },
          { name: 'Risks', note: 'A full disk loses a note.' },
        ]),
        title: 'The frame',
      },
      {
        scene: stack(
          SLICES.map((name, index) =>
            index === 0
              ? { name, note: 'Next. Add, restart, read.', look: 'key' }
              : { name, note: 'Later.' },
          ),
        ),
        title: 'The slices',
      },
    ],
  },
];

const chooseArchitecture: readonly Part[] = [
  {
    title: 'Choose the architecture',
    says: 'It recommends. You decide.',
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
        scene: plate(
          [
            { at: [0, 0, 0], size: [3.4, 1, 0.5], look: 'open' },
            { at: [0, 0, 0.5] },
            { at: [2.4, 0, 0.5] },
          ],
          { unit: 36 },
        ),
        title: 'Ask what can change the answer.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [3, 1.6, 0.35], look: 'dark' },
            { at: [0.3, 0.3, 0.35], size: [1, 1, 1.3] },
            { at: [1.7, 0.3, 0.35], size: [1, 1, 0.8] },
            key([0.1, 0.1, 1.85], [0, 0, 0.9], [1.4, 1.4, 0.35]),
          ],
          { unit: 36 },
        ),
        title: 'Test what decides.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0] },
            key([1, 0, 0], [0, 0, 1.5]),
            { at: [2, 0, 0] },
            { at: [0.4, 2.4, 0], size: [1.9, 1, 0.6], look: 'dark' },
          ],
          { unit: 35 },
        ),
        title: 'The best fit, not the habit.',
      },
    ],
  },
  {
    title: 'Simplest first',
    cards: [
      {
        scene: plate([key([0, 0, 0], [0, 0, 1], [1.6, 1.6, 1.6])], { unit: 36 }),
        title: 'One unit.',
      },
      {
        scene: plate(
          [
            { at: [0, 0, 0], size: [1.6, 1.6, 1.6] },
            { at: [1.6, 0.65, 0.3], size: [0.9, 0.3, 0.3], look: 'dark' },
            key([2.5, 0.3, 0], [1, 0, 0]),
          ],
          { unit: 36 },
        ),
        title: 'More only for a named need.',
      },
    ],
  },
  {
    title: 'Output',
    says: 'One yes takes the advice.',
    scene: stack([
      { name: 'Recommendation', note: 'One app with clear parts.', look: 'key' },
      { name: 'Options', note: 'What each one costs.' },
      { name: 'Facts', note: '200 users a day.' },
      { name: 'Assumptions', note: 'No second team this year.', look: 'dark' },
      { name: 'Risks', note: 'A slow report blocks the app.', look: 'open' },
    ]),
    label:
      'A stack with five layers: the recommendation, the options, the facts, the assumptions and the risks.',
  },
];

const auditCodebase: readonly Part[] = [
  {
    title: 'Audit a codebase',
    says: 'It looks. It changes nothing.',
    scene: {
      unit: 40,
      blocks: group([4, 4, 3], (x, y, z) =>
        ['3 1 1', '1 3 2', '0 3 0', '3 3 0'].includes(`${String(x)} ${String(y)} ${String(z)}`)
          ? { look: 'key' }
          : {},
      ),
      floors: [[-0.6, -0.6, 5.4, 5.4]],
    },
    label: 'A large block of grey parts. Four of the parts are orange.',
  },
  {
    title: 'Look',
    cards: [
      {
        scene: plate(
          group([4, 4, 1], (x, y) => ({
            at: [x, y, 0],
            size: [1, 1, 0.5],
            ...(x > 1 && y > 1 ? key([x, y, 0], [0, 0, 0.7], [1, 1, 0.5]) : {}),
          })),
          { unit: 29 },
        ),
        title: 'Set the scope.',
      },
      { scene: falling(true), title: 'The worst risk first.' },
      {
        scene: plate(
          [
            ...eight((x, y, z) => {
              if (x === 1 && y === 1) return z === 0 ? { look: 'key' } : undefined;
              return {};
            }),
            { at: [2.7, 0.7, 0], from: [-1.7, 0.3, 1], step: 4 },
          ],
          { unit: 31 },
        ),
        title: 'Check it at the source.',
      },
    ],
  },
  {
    title: 'Findings',
    says: 'A suspicion is not a finding.',
    cards: [
      { scene: finding(2, true), title: 'P0', text: 'A security hole or lost data.' },
      { scene: finding(1.5, false), title: 'P1', text: 'Wrong behavior.' },
      { scene: finding(1.05, false), title: 'P2', text: 'A weak test.' },
      { scene: finding(0.6, false), title: 'P3', text: 'A small clarity point.' },
    ],
  },
  {
    title: 'Report',
    says: 'Each gap has the check that closes it.',
    scene: stack([
      { name: 'Fix this first', note: 'Anyone can open any invoice.', look: 'key' },
      { name: 'Findings', note: 'One P0, two P1, three P2.' },
      { name: 'Gaps', note: 'No load test ran.', look: 'open' },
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
