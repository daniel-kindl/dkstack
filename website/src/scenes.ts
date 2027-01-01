/** The pictures of the website, each a scene of blocks. `key` is always the part that matters. */
import { group, type Block, type Look, type Scene, type Thing } from './blocks.ts';

/** The frame of a picture in the run and of a picture in the list of the skills. */
const STEP = [480, 368] as const;
const PLATE = [240, 190] as const;
const SMALL = 32;

/** The key block, which comes in from above. */
export const key = (
  at: Block['at'],
  from: Block['at'] = [0, 0, 1.2],
  size?: Block['at'],
): Block => ({
  at,
  look: 'key',
  from,
  step: 5,
  ...(size === undefined ? {} : { size }),
});

/** A whole cube: one block after the other, and the key block last. */
export const cube: Scene = {
  unit: 70,
  blocks: group([4, 4, 4], (x, y, z) =>
    x === 3 && y === 3 && z === 3
      ? { look: 'key', from: [0, 0, 2.4], step: 42 }
      : { from: [0, 0, 1.6], step: z * 9 + x + y },
  ),
  floors: [[-0.55, -0.55, 5.1, 5.1]],
};

/** The mark of dkstack: one cube, and the key block drawn over its front corner. */
export const mark: readonly Block[] = [
  { at: [0, 0, 0], size: [2, 2, 2] },
  { at: [1, 1, 1], look: 'key' },
];

const FAILED = new Set(['2 1', '4 2']);

/** The 24 tests of the run, where two fail until the fix. */
const tests = (isFixed: boolean): Scene => ({
  frame: STEP,
  unit: 41,
  blocks: group([6, 4, 1], (x, y) => {
    const isFailed = FAILED.has(`${String(x)} ${String(y)}`);
    const look: Look = isFailed ? 'key' : 'plain';
    const at = [x * 1.14, y * 1.14, 0] as const;
    if (!isFailed) return { at, size: [1, 1, 0.8], look, ...(isFixed ? {} : { step: x + y }) };
    return isFixed
      ? { at, size: [1, 1, 0.8], look, from: [0, 0, 2.4], step: 6 + x * 2 }
      : { at, size: [1, 1, 0.12], look, from: [0, 0, 0.7], step: 10 + x };
  }),
  floors: [[-0.5, -0.5, 7.7, 5.4]],
  things: [...FAILED].map((place): Thing => {
    const [x = 0, y = 0] = place.split(' ').map(Number);
    return {
      at: [x * 1.14 + 0.5, y * 1.14 + 0.5, isFixed ? 1 : 0.3],
      kind: isFixed ? 'pass' : 'fail',
      step: isFixed ? 12 + x * 2 : 14 + x,
    };
  }),
});

/** The moments of the run, in their order. */
export const run = {
  cause: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([3, 3, 3], (x, y, z) => {
        if (x === 1 && y === 1 && z === 1) return { look: 'key', sign: 'bug' };
        return x > 0 && y > 0 && z > 0 ? undefined : {};
      }),
      { at: [3.6, 0.2, 0], from: [-1.6, 0.8, 2], step: 6 },
      { at: [0.2, 3.6, 0], from: [0.8, -1.6, 2], step: 10 },
      { at: [3.3, 3.3, 0], from: [-1.3, -1.3, 2], step: 2 },
    ],
    floors: [[-0.3, -0.3, 4.9, 4.9]],
    things: [{ at: [2, 1.3, 1.2], kind: 'lens', step: 16 }],
  },
  red: tests(false),
  green: tests(true),
  review: {
    frame: STEP,
    unit: 41,
    blocks: [
      { at: [0, 0, 0], size: [3.9, 0.3, 4.3] },
      ...[0, 1, 2, 3].flatMap((line): Block[] => [
        {
          ...key([0.3, 0.3, 3.3 - line], [0, 0.8, 0], [0.75, 0.2, 0.75]),
          sign: 'check',
          step: 8 + line * 4,
        },
        { at: [1.35, 0.3, 3.55 - line], size: [2.1, 0.12, 0.25], look: 'dark' },
      ]),
      { at: [2.9, 1.7, 0], size: [1.4, 1.4, 1.3], look: 'dark', sign: 'eyes' },
    ],
    floors: [[-0.5, -0.5, 5.3, 4.1]],
    things: [{ at: [3, 0.5, 1.6], kind: 'lens', step: 26 }],
  },
  limits: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([3, 3, 3], (x, y, z) => (x > 0 && y > 0 && z > 0 ? undefined : {})),
      {
        at: [1, 1, 1],
        size: [2, 2, 2],
        look: 'open',
        sign: 'question',
        from: [0, 0, 0.8],
        step: 6,
      },
    ],
    floors: [[-0.5, -0.5, 4.4, 4.4]],
  },
  merge: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([3, 3, 3], (x, y, z) => (x === 2 && y === 2 && z === 2 ? undefined : {})),
      { at: [2, 2, 3.5], look: 'key', from: [0, 0, 0.9], step: 4 },
    ],
    guides: [
      [
        [3, 2, 3],
        [3, 2, 3.5],
      ],
      [
        [3, 3, 2],
        [3, 3, 3.5],
      ],
      [
        [2, 3, 3],
        [2, 3, 3.5],
      ],
    ],
    floors: [[-0.5, -0.5, 4.4, 4.4]],
    things: [{ at: [2.6, 2.8, 4.5], kind: 'cursor', step: 10 }],
  },
} satisfies Record<string, Scene>;

/** A scene in the frame of a small picture. */
export const plate = (blocks: readonly Block[], more: Partial<Scene> = {}): Scene => ({
  frame: PLATE,
  unit: SMALL,
  blocks,
  ...more,
});

/** The screen of an app, seen from the left: a board with a header and its parts. */
export const board = (parts: readonly Block[], things: readonly Thing[] = []): Scene =>
  plate([{ at: [0, 0, 0], size: [3.6, 0.3, 3] }, ...parts], { unit: 30, things });
export const header: Block = { at: [0.3, 0.3, 2.35], size: [3, 0.15, 0.35], look: 'dark' };

/** A sheet of paper that stands, with its lines as [width, look]. */
const sheet = (
  [x, y, z]: Block['at'],
  lines: readonly (readonly [number, Look])[],
  look: Look = 'plain',
): Block[] => [
  { at: [x, y, z], size: [2.3, 0.25, 2.8], look },
  ...lines.map(([width, color], index): Block => ({
    at: [x + 0.3, y + 0.25, z + 2.2 - index * 0.5],
    size: [width, 0.1, 0.24],
    look: color,
  })),
];

/** The picture of each skill. It has signs and things, but no words: an icon has no font. */
export const plates: Readonly<Record<string, Scene>> = {
  // An agent with a question.
  'clarify-idea': plate(
    [
      { at: [0, 0, 0], size: [1.5, 1.5, 1.3], look: 'dark', sign: 'eyes' },
      { ...key([1.9, -0.9, 0], [0, 0, 1.2], [1.9, 1.9, 1.9]), sign: 'question' },
    ],
    { unit: 32 },
  ),
  // A sheet, and its last line says how to check it.
  'write-spec': plate(
    [
      { at: [0, 0, 0], size: [2.7, 0.3, 3.2] },
      ...[1.9, 1.4].map((width, index): Block => ({
        at: [0.35, 0.3, 2.55 - index * 0.55],
        size: [width, 0.1, 0.26],
        look: 'dark',
      })),
      { ...key([0.35, 0.3, 0.3], [0, 1, 0], [1.4, 0.4, 1.4]), sign: 'check' },
    ],
    { unit: 34 },
  ),
  // One cube in slices.
  'plan-slices': plate(
    [0, 1, 2].map((slice) => ({
      at: [slice * 1.25, 0, 0],
      size: [0.7, 2.4, 2.4],
      look: slice === 2 ? 'key' : 'plain',
      from: [-slice * 0.55, 0, 0],
      step: 3 + slice,
    })),
    { unit: 30 },
  ),
  // Two designs, and the one that it recommends.
  'choose-architecture': plate(
    [
      ...[0, 1, 2].map((z): Block => ({ at: [-1.1, 1.3, z] })),
      ...group([2, 2, 1], (x, y) => key([x + 1, y, 0])),
    ],
    { unit: 29, things: [{ at: [2, 1, 1.4], kind: 'pass', step: 14 }] },
  ),
  // The weak place of the whole.
  'audit-codebase': plate(
    group([3, 3, 3], (x, y, z) => (x === 1 && y === 2 && z === 1 ? { look: 'key' } : {})),
    { unit: 28, things: [{ at: [1.5, 3, 1.5], kind: 'lens', step: 6 }] },
  ),
  // The new piece on what is there.
  'build-change': plate(
    [...group([2, 2, 1]), { ...key([0.3, 0.3, 1], [0, 0, 1.4], [1.4, 1.4, 1.4]), sign: 'plus' }],
    { unit: 33 },
  ),
  // The bug in the whole.
  'debug-failure': plate(
    [
      { at: [0, 0, 0], size: [2.6, 1, 2.6] },
      { at: [1.7, 1, 0], size: [0.9, 1.6, 0.9] },
      { ...key([0, 1.2, 0], [0, 0, 1], [1.5, 1.4, 1.5]), sign: 'bug' },
    ],
    { unit: 33 },
  ),
  // The same height with fewer parts.
  'simplify-code': plate(
    [
      ...group([2, 2, 4], (x, y, z) => ({
        at: [x / 2 - 1.3, y / 2 + 0.8, z / 2],
        size: [0.5, 0.5, 0.5],
      })),
      key([1, -0.4, 0], [-1, 0.6, 0], [1, 1, 2]),
    ],
    { unit: 34 },
  ),
  // The time gets short.
  'optimize-performance': plate(
    [2.6, 1.9, 1.2, 0.35].map((height, index) => ({
      at: [index * 1.15, 0, 0],
      size: [1, 1, height],
      look: index === 3 ? 'key' : 'plain',
      from: [0, 0, 0.5],
      step: index * 3,
    })),
    { unit: 31, things: [{ at: [3.95, 0.5, 1.15], kind: 'clock', step: 14 }] },
  ),
  // The gap in the wall is closed.
  'fix-risks': plate(
    group([3, 1, 3], (x, y, z) =>
      x === 1 && z === 1 ? { ...key([x, y, z], [0, 1.6, 0]), sign: 'lock' } : {},
    ),
    { unit: 36 },
  ),
  // A command, and it passes.
  'set-up-checks': plate([{ at: [0, 0, 0], size: [3.2, 0.5, 2.5], look: 'dark', sign: 'prompt' }], {
    unit: 36,
    things: [{ at: [3.2, 0.2, 2.6], kind: 'pass', step: 8 }],
  }),
  'design-ui': board(
    [
      header,
      { at: [0.3, 0.3, 1], size: [1.35, 0.15, 1.05], from: [0, 0.8, 0], step: 2 },
      { at: [1.95, 0.3, 1], size: [1.35, 0.15, 1.05], from: [0, 0.8, 0], step: 4 },
      key([1.95, 0.3, 0.3], [0, 1, 0], [1.35, 0.2, 0.4]),
    ],
    [{ at: [2.8, 0.5, 0.5], kind: 'cursor', step: 10 }],
  ),
  // One part is not in its place.
  'review-ui': board(
    [
      header,
      { at: [0.3, 0.3, 1], size: [1.35, 0.15, 1.05] },
      key([1.95, 0.3, 0.55], [0, 0.7, 0.45], [1.35, 0.15, 1.05]),
    ],
    [{ at: [2.9, 0.45, 0.9], kind: 'lens', step: 10 }],
  ),
  // What goes out, what comes in, and the lens over it.
  'review-change': plate(
    [
      { at: [0, 0, 0], size: [3.2, 0.3, 2.8] },
      { at: [0.3, 0.3, 1.5], size: [0.9, 0.2, 0.9], look: 'dark', sign: 'minus' },
      { at: [1.4, 0.3, 1.8], size: [1.5, 0.1, 0.28], look: 'dark' },
      { ...key([0.3, 0.3, 0.35], [0, 0.8, 0], [0.9, 0.2, 0.9]), sign: 'plus' },
      key([1.4, 0.3, 0.65], [0, 0.8, 0], [1.5, 0.1, 0.28]),
    ],
    { unit: 33, things: [{ at: [2.6, 0.5, 0.75], kind: 'lens', step: 10 }] },
  ),
  // Pages, and the pen on the one that is out of date.
  'update-docs': plate(
    [
      ...[0, 1].map((page): Block => ({ at: [0, page * 0.9, 0], size: [2.3, 0.25, 2.8] })),
      { ...key([0, 1.8, 0], [0, 1, 0], [2.3, 0.25, 2.8]), sign: 'pen' },
    ],
    { unit: 31 },
  ),
  // Many lines get few.
  'write-clearly': plate(
    [
      ...sheet(
        [0, 0, 0],
        [1.7, 1.5, 1.7, 1.2].map((width) => [width, 'dark'] as const),
      ),
      ...sheet([2, -2, 0], [[1.7, 'key']]),
    ],
    { unit: 30 },
  ),
  // A parcel with a band.
  'write-pr': plate(
    [
      { at: [0, 0, 0], size: [1.1, 2.4, 1.7] },
      key([1.1, 0, 0], [0, 0, 1], [0.45, 2.4, 1.7]),
      { at: [1.55, 0, 0], size: [1.1, 2.4, 1.7] },
    ],
    { unit: 31 },
  ),
  // One of four.
  'pick-skill': plate(
    [0, 1, 2, 3].map((x) => (x === 2 ? key([x, 0, 0.9], [0, 0, -0.9]) : { at: [x, 0, 0] })),
    { unit: 34, things: [{ at: [2.5, 0.8, 1.9], kind: 'cursor', step: 9 }] },
  ),
  // All the steps to the top.
  'deliver-change': plate(
    [1, 2, 3, 4].flatMap((height, step) =>
      group([1, 1, height], (_x, _y, z) =>
        z === 3
          ? key([0, 3 - step, z])
          : { at: [0, 3 - step, z], from: [0, 0, 0.6], step: step * 2 },
      ),
    ),
    { unit: 23, things: [{ at: [0.5, 0.5, 4], kind: 'flag', step: 12 }] },
  ),
  // An agent and its helpers, each with a part of the job.
  'delegate-work': plate(
    [
      { at: [0, 0, 0], size: [1.8, 1.8, 1.8], look: 'dark', sign: 'eyes' },
      ...[
        [-0.8, 2.3],
        [2.3, -0.8],
      ].flatMap(([x = 0, y = 0], index): Block[] => [
        { at: [x, y, 0], size: [1.2, 1.2, 1], look: 'dark', sign: 'eyes' },
        {
          ...key([x + 0.2, y + 0.2, 1], [0, 0, 1], [0.8, 0.8, 0.8]),
          step: 3 + index * 4,
        },
      ]),
    ],
    { unit: 31 },
  ),
  // A ground with its first blocks.
  'set-up-dkstack': plate(
    [
      { at: [0, 0, 0], size: [3.2, 3.2, 0.35], look: 'dark' },
      { at: [0.4, 0.4, 0.35] },
      { at: [1.8, 0.4, 0.35] },
      { at: [0.4, 1.8, 0.35] },
      key([1.8, 1.8, 0.35], [0, 0, 1.3]),
    ],
    { unit: 29 },
  ),
  // First with support, then without it.
  'teach-me': plate(
    [
      { at: [0, 0, 0], size: [1.2, 1.2, 1.2] },
      { at: [0, 0, 1.2], size: [1.2, 1.2, 1.2], sign: 'question' },
      { ...key([1.6, -1.6, 0], [0, 0, 1.2], [1.2, 1.2, 1.2]), sign: 'check' },
    ],
    { unit: 34 },
  ),
};
