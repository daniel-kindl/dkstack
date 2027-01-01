/** The pictures of the website, each a scene of blocks. `key` is always the part that matters. */
import { group, type Block, type Look, type Scene } from './blocks.ts';

/** The frame of a picture in the run and of a picture in the list of the skills. */
const STEP = [460, 360] as const;
const PLATE = [240, 190] as const;
const SMALL = 32;

/** A whole cube: one block after the other, and the key block last. */
export const cube: Scene = {
  unit: 70,
  blocks: group([4, 4, 4], (x, y, z) =>
    x === 3 && y === 3 && z === 3
      ? { look: 'key', from: [0, 0, 2.4], step: 42 }
      : { from: [0, 0, 1.6], step: z * 9 + x + y },
  ),
  floors: [[-0.9, -0.9, 6.2, 6.2]],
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
});

/** The moments of the run, in their order. */
export const run = {
  cause: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([3, 3, 3], (x, y, z) => {
        if (x === 1 && y === 1 && z === 1) return { look: 'key' };
        return x > 0 && y > 0 && z > 0 ? undefined : {};
      }),
      { at: [3.6, 0.2, 0], from: [-1.6, 0.8, 2], step: 6 },
      { at: [0.2, 3.6, 0], from: [0.8, -1.6, 2], step: 10 },
      { at: [3.3, 3.3, 0], from: [-1.3, -1.3, 2], step: 2 },
    ],
    floors: [[-0.5, -0.5, 5.6, 5.6]],
  },
  red: tests(false),
  green: tests(true),
  review: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([2, 3, 3]),
      { at: [2.45, -0.6, 0], size: [0.1, 4.2, 3.5], look: 'key', from: [-2.4, 0, 0], step: 4 },
      ...group([1, 3, 3], (x, y, z) => ({ at: [x + 3, y, z], from: [-0.9, 0, 0], step: 8 })),
    ],
    floors: [[-0.5, -1, 5, 5]],
  },
  limits: {
    frame: STEP,
    unit: 47,
    blocks: [
      ...group([3, 3, 3], (x, y, z) => (x > 0 && y > 0 && z > 0 ? undefined : {})),
      { at: [1, 1, 1], size: [2, 2, 2], look: 'open', from: [0, 0, 0.8], step: 6 },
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
  },
} satisfies Record<string, Scene>;

const plate = (blocks: readonly Block[], more: Partial<Scene> = {}): Scene => ({
  frame: PLATE,
  unit: SMALL,
  blocks,
  ...more,
});
const key = (at: Block['at'], from: Block['at'] = [0, 0, 1.2], size?: Block['at']): Block => ({
  at,
  look: 'key',
  from,
  step: 5,
  ...(size === undefined ? {} : { size }),
});

/** The screen of an app, seen from the left: a board with a header and its parts. */
const board = (parts: readonly Block[]): Scene =>
  plate([{ at: [0, 0, 0], size: [3.6, 0.3, 3] }, ...parts], { unit: 30 });
const header: Block = { at: [0.3, 0.3, 2.35], size: [3, 0.15, 0.35], look: 'dark' };

/** The picture of each skill. */
export const plates: Readonly<Record<string, Scene>> = {
  // What is unclear is open. The answer fills it.
  'clarify-idea': plate(
    group([2, 2, 2], (x, y, z) => {
      if (x === 1 && y === 1 && z === 1) return { look: 'open' };
      if (x === 1 && y === 1) return key([x, y, z], [0.9, 0.9, 0]);
      return z === 1 && x + y === 1 ? { look: 'open' } : {};
    }),
  ),
  // The sheet says what must stand on it.
  'write-spec': plate(
    [
      { at: [0, 0, 0], size: [3, 3, 0.3], look: 'key', from: [0, 0, 1], step: 2 },
      { at: [0.5, 0.5, 0.3], size: [2, 2, 1.8], look: 'open', step: 8 },
    ],
    { unit: 30 },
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
    { unit: 29 },
  ),
  // The weak places of the whole.
  'audit-codebase': plate(
    group([3, 3, 3], (x, y, z) =>
      ['2 0 1', '1 2 2', '0 2 0'].includes(`${String(x)} ${String(y)} ${String(z)}`)
        ? { look: 'key', from: [x === 2 ? 0.8 : 0, y === 2 ? 0.8 : 0, 0], step: 4 + z * 3 }
        : {},
    ),
    { unit: 27 },
  ),
  'build-change': plate([...group([2, 2, 1]), key([0, 0, 1], [0, 0, 1.4])]),
  'debug-failure': plate(
    [
      ...group([2, 2, 2], (x, y, z) => {
        if (x === 1 && y === 1) return z === 0 ? { look: 'key' } : undefined;
        return {};
      }),
      { at: [2.7, 0.7, 0], from: [-1.7, 0.3, 1], step: 4 },
    ],
    { unit: 31 },
  ),
  // The same height with fewer parts.
  'simplify-code': plate(
    [
      ...group([2, 2, 4], (x, y, z) => ({
        at: [x / 2 - 1.7, y / 2 + 1, z / 2],
        size: [0.5, 0.5, 0.5],
      })),
      key([1, -0.4, 0], [-1, 0.6, 0], [1, 1, 2]),
    ],
    { unit: 34 },
  ),
  'optimize-performance': plate(
    [2.6, 1.9, 1.2, 0.35].map((height, index) => ({
      at: [index * 1.15, 0, 0],
      size: [1, 1, height],
      look: index === 3 ? 'key' : 'plain',
      from: [0, 0, 0.5],
      step: index * 3,
    })),
    { unit: 32 },
  ),
  // The gap in the wall is closed.
  'fix-risks': plate(
    group([4, 1, 3], (x, y, z) => (x === 2 && z === 1 ? key([x, y, z], [0, 1.6, 0]) : {})),
    { unit: 29 },
  ),
  // A place to test the block.
  'set-up-checks': plate(
    [
      { at: [0, 0, 0], size: [2.6, 2.6, 0.3] },
      key([0.8, 0.8, 0.3], [0, 0, 1.2]),
      { at: [0.3, 0.3, 1.3], size: [2, 2, 0.9], look: 'open', step: 9 },
    ],
    { unit: 30 },
  ),
  'design-ui': board([
    header,
    { at: [0.3, 0.3, 1], size: [1.35, 0.15, 1.05], from: [0, 0.8, 0], step: 2 },
    { at: [1.95, 0.3, 1], size: [1.35, 0.15, 1.05], from: [0, 0.8, 0], step: 4 },
    key([1.95, 0.3, 0.3], [0, 1, 0], [1.35, 0.2, 0.4]),
  ]),
  // One part is not in its place.
  'review-ui': board([
    header,
    { at: [0.3, 0.3, 1], size: [1.35, 0.15, 1.05] },
    { at: [1.95, 0.3, 1], size: [1.35, 0.15, 1.05], look: 'open' },
    key([1.95, 1.1, 0.75], [0, -0.7, 0.25], [1.35, 0.15, 1.05]),
  ]),
  // A check between two parts.
  'review-change': plate(
    [
      ...group([1, 2, 2]),
      key([1.4, -0.4, 0], [-1.3, 0, 0], [0.12, 2.8, 2.5]),
      ...group([1, 2, 2], (x, y, z) => ({ at: [x + 1.9, y, z] })),
    ],
    { unit: 31 },
  ),
  // A stack of pages, and the one that is out of date.
  'update-docs': plate(
    [0, 1, 2, 3, 4].map((page) =>
      page === 3
        ? key([0.45, 0.2, page * 0.42], [1.3, 0, 0], [2.2, 2.8, 0.3])
        : { at: [0, 0, page * 0.42], size: [2.2, 2.8, 0.3] },
    ),
    { unit: 29 },
  ),
  // A long line gets short.
  'write-clearly': plate(
    [
      ...[0, 1, 2, 3, 4].map((x): Block => ({ at: [x * 1.12, 0, 0], size: [1, 0.8, 0.5] })),
      key([0, 2, 0], [0, -0.8, 0], [1, 0.8, 0.5]),
      key([1.12, 2, 0], [0, -0.8, 0], [1, 0.8, 0.5]),
    ],
    { unit: 31 },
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
  'pick-skill': plate(
    [0, 1, 2, 3].map((x) => (x === 2 ? key([x, 0, 0.9], [0, 0, -0.9]) : { at: [x, 0, 0] })),
    { unit: 34 },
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
    { unit: 27 },
  ),
  // One job, and its helpers around it.
  'delegate-work': plate(
    [
      { at: [0, 0, 0], size: [2, 2, 2] },
      ...[
        [2.6, 0.1, 0],
        [2.6, 2.6, 0],
        [0.1, 2.6, 0],
      ].map(([x = 0, y = 0, z = 0], index): Block => ({
        at: [x, y, z],
        size: [0.8, 0.8, 0.8],
        look: 'key',
        from: [x > 2 ? -0.6 : 0, y > 2 ? -0.6 : 0, 0.8],
        step: 3 + index * 3,
      })),
    ],
    { unit: 29 },
  ),
  // A ground with its first block.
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
      { at: [0, 0, 0] },
      { at: [0, 0, 1] },
      { at: [1.5, 0, 0], look: 'open' },
      { at: [1.5, 0, 1] },
      key([3, 0, 1], [0, 0, -1]),
    ],
    { unit: 32 },
  ),
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr'];
const SALES = [2, 3, 4, 5];

/** The sales of each month as a tower. March misses a block. */
const sales = (top: Look): Scene => ({
  unit: 44,
  blocks: SALES.flatMap((height, month) =>
    group([1, 1, height], (_x, _y, z) => ({
      at: [month * 1.7, 0, z],
      from: [0, 0, 0.7],
      step: month * 4 + z * 2,
      ...(month === 2 && z === height - 1 ? { look: top, step: 24 } : {}),
    })),
  ),
  floors: [[-0.6, -0.6, 7.3, 2.9]],
  labels: MONTHS.map((text, month) => ({ at: [month * 1.7 + 0.5, 1.75, 0], text })),
});

const CARD = [280, 220] as const;
const tower = (x: number, look: Look, step: number): Block[] => [
  { at: [x, 0, 0] },
  { at: [x, 0, 1] },
  { at: [x, 0, 2], look, step },
];

/** The pictures of `debug-failure`. They go on with one bug: March shows 812 and not 1,024. */
export const debug = {
  report: sales('open'),
  command: {
    frame: CARD,
    unit: 40,
    blocks: [
      { at: [0, 0, 0], size: [3.4, 2, 0.35], look: 'dark' },
      { at: [0.5, 0.5, 0.35] },
      { at: [0.5, 0.5, 1.35] },
      { at: [1.9, 0.5, 0.35], look: 'key', from: [0, 0, 1], step: 4 },
    ],
  },
  same: {
    frame: CARD,
    unit: 36,
    blocks: [0, 1, 2].flatMap((time) => tower(time * 1.6, 'open', 3 + time * 4)),
  },
  small: {
    frame: CARD,
    unit: 30,
    blocks: [
      ...group([3, 3, 1], (x, y) => ({ at: [x * 1.25, y * 1.25, 0], look: 'open' })),
      { at: [4.6, 1.25, 0], look: 'key', from: [-3.35, 0, 0], step: 6 },
    ],
  },
  suspects: {
    unit: 50,
    blocks: [0, 1, 2, 3].flatMap((suspect): Block[] =>
      suspect < 3
        ? [{ at: [suspect * 2, 0, 0], size: [1.2, 1.2, 1.6], look: 'open' }]
        : [
            {
              at: [suspect * 2, 0, 0],
              size: [1.2, 1.2, 1.6],
              look: 'key',
              from: [0, 0, 1.2],
              step: 8,
            },
          ],
    ),
    floors: [[-0.3, -0.3, 7.8, 1.8]],
  },
  bugIn: {
    frame: CARD,
    unit: 42,
    blocks: [
      { at: [0, 0, 0] },
      { at: [0, 0, 1], look: 'key', from: [1.4, 0, 0], step: 4 },
      { at: [0, 0, 2], look: 'open' },
    ],
  },
  bugOut: {
    frame: CARD,
    unit: 42,
    blocks: [
      { at: [0, 0, 0] },
      { at: [0, 0, 1] },
      { at: [0, 0, 2], from: [0, 0, 0.9], step: 12 },
      { at: [1.7, 0, 0], look: 'key', from: [-1.7, 0, 1], step: 8 },
    ],
  },
  bugBack: {
    frame: CARD,
    unit: 42,
    blocks: [
      { at: [0, 0, 0] },
      { at: [0, 0, 1], look: 'key', from: [1.4, 0, 0], step: 18 },
      { at: [0, 0, 2], look: 'open' },
    ],
  },
  found: {
    frame: CARD,
    unit: 44,
    blocks: [
      { at: [0, 0, 0] },
      { at: [0, 0, 1], look: 'key', from: [0, 0.8, 0], step: 4 },
      { at: [0, 0, 2], look: 'open' },
    ],
  },
  fixed: sales('key'),
} satisfies Record<string, Scene>;
