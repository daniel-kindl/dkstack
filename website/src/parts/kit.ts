/** The pictures that come back on the pages. They have the same sizes, colors and words on each one. */
import { LARGE, LETTER, SMALL, type Block, type Look, type Scene, type Thing } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import type { Sign, ThingName } from '../signs.ts';

/** What a block shows: words, or a look with words or a sign. */
export type Entry = string | { words?: string; sign?: Sign; look?: Look; badge?: ThingName };

interface Options {
  things?: readonly Thing[];
  /** The words of the person or of the agent, over the first block. */
  you?: string;
  agent?: string;
  /** What stands on the last corner. */
  badge?: ThingName;
  isLarge?: boolean;
  isCode?: boolean;
}

const HIGH = 0.95;

const partsOf = (entry: Entry): Exclude<Entry, string> =>
  typeof entry === 'string' ? { words: entry } : entry;

/** An entry without what is not set. */
const shown = (entry: Entry): Pick<Block, 'words' | 'sign' | 'look'> => {
  const { words, sign, look: own, badge } = partsOf(entry);
  // A part that fails is broken, and not the part to look for.
  const look = own === 'key' && badge === 'fail' ? 'wrong' : own;
  return {
    ...(words === undefined ? {} : { words }),
    ...(sign === undefined ? {} : { sign }),
    ...(look === undefined ? {} : { look }),
  };
};

/** The width that the longest of the words needs. */
export const widthOf = (entries: readonly Entry[], isLarge = false): number => {
  const longest = Math.max(0, ...entries.map((entry) => partsOf(entry).words?.length ?? 0));
  return Math.max(1.1, (longest * LETTER + 14) / (isLarge ? LARGE : SMALL));
};

const scene = (blocks: readonly Block[], things: readonly Thing[], isLarge = false): Scene =>
  isLarge ? { blocks, things } : plate(blocks, { things });

const message = ({ you, agent: its }: Options, at: Block['at'], step: number): Thing[] => [
  ...(you === undefined ? [] : [{ at, kind: 'you' as const, words: you, step }]),
  ...(its === undefined ? [] : [{ at, kind: 'agent' as const, words: its, step }]),
];

/** Another agent, such as a helper or a reviewer: a dark block with two eyes. */
export const agent = (at: Block['at'], more: Partial<Block> = {}): Block => ({
  at,
  size: [1.2, 1.2, 1.1],
  look: 'dark',
  sign: 'eyes',
  ...more,
});

/** The Cube, which is the agent of the person. */
export const cube = (at: Block['at'], more: Partial<Block> = {}): Block =>
  agent(at, { look: 'key', ...more });

/** One large block with a sign or a word. */
export const one = (look: Look, sign?: Sign, options: Options & { words?: string } = {}): Scene =>
  plate(
    [
      {
        at: [0, 0, 0],
        size: [1.5, 1.5, 1.5],
        look,
        ...(sign === undefined ? {} : { sign }),
        ...(options.words === undefined ? {} : { words: options.words }),
        ...(look === 'key' ? { from: [0, 0, 0.8], step: 2 } : {}),
      },
    ],
    {
      things: [
        ...message(options, [0.6, 0.8, 1.9], 6),
        ...(options.badge === undefined
          ? []
          : [{ at: [1.5, 0.2, 1.7] as const, kind: options.badge, step: 6 }]),
        ...(options.things ?? []),
      ],
    },
  );

/** Blocks beside each other, from the left to the right. */
export function row(entries: readonly Entry[], options: Options = {}): Scene {
  const { isLarge, things = [], badge, isCode = false } = options;
  const width = widthOf(entries, isLarge);
  const last = entries.length * (width + 0.08);
  return scene(
    entries.map((entry, index) => ({
      at: [index * (width + 0.08), 0, 0],
      size: [width, 1.1, 1.1],
      ...shown(entry),
      isCode,
      from: [0, 0, 0.8],
      step: index * 4,
    })),
    [
      ...entries.flatMap((entry, index): Thing[] => {
        const kind = partsOf(entry).badge;
        return kind === undefined
          ? []
          : [{ at: [(index + 0.5) * (width + 0.08), 0.5, 1.4], kind, step: index * 4 + 5 }];
      }),
      ...message(options, [0.5, 0.5, 1.4], entries.length * 4 + 2),
      ...(badge === undefined
        ? []
        : [{ at: [last, 0.1, 1.35] as const, kind: badge, step: entries.length * 4 + 2 }]),
      ...things,
    ],
    isLarge,
  );
}

/** Blocks on each other, the first one on top. */
export function pile(entries: readonly Entry[], options: Options = {}): Scene {
  const { isLarge, things = [], badge, isCode = false } = options;
  const width = Math.max(1.8, widthOf(entries, isLarge));
  const top = entries.length * (HIGH + 0.05);
  return scene(
    entries.map((entry, index) => ({
      at: [0, 0, (entries.length - 1 - index) * (HIGH + 0.05)],
      size: [width, 1.1, HIGH],
      ...shown(entry),
      isCode,
      from: [0, 0, 0.8],
      step: (entries.length - 1 - index) * 4,
    })),
    [
      ...entries.flatMap((entry, index): Thing[] => {
        const kind = partsOf(entry).badge;
        const z = (entries.length - 1 - index) * (HIGH + 0.05) + HIGH / 2;
        return kind === undefined ? [] : [{ at: [width, 0.45, z], kind, step: 14 + index * 3 }];
      }),
      ...message(options, [0.5, 0.5, top + 0.25], entries.length * 4 + 2),
      ...(badge === undefined
        ? []
        : [{ at: [width, 0.2, top + 0.15] as const, kind: badge, step: entries.length * 4 + 2 }]),
      ...things,
    ],
    isLarge,
  );
}

/** Two piles beside each other. The first entry of each one is on top. */
export function piles(
  [left, right]: readonly [readonly Entry[], readonly Entry[]],
  { isLarge, things = [] }: Options = {},
): Scene {
  const width = widthOf([...left, ...right], isLarge);
  const pitch = (width + 1.5) / 2;
  return scene(
    [left, right].flatMap((entries, side) =>
      entries.map((entry, index): Block => ({
        at: [side * pitch, -side * pitch, (entries.length - 1 - index) * (HIGH + 0.05)],
        size: [width, 1.1, HIGH],
        ...shown(entry),
        from: [0, 0, 0.8],
        step: side * 8 + (entries.length - index) * 3,
      })),
    ),
    things,
    isLarge,
  );
}

/** What a test wants and what it gets. */
export const verdict = (want: string, got: string): Scene =>
  pile([want === got ? got : { words: got, look: 'wrong' }, want], {
    badge: want === got ? 'pass' : 'fail',
  });

/** A sheet with lines, or a terminal when it is dark. */
export function page(lines: readonly string[], options: Options & { look?: Look } = {}): Scene {
  const { isLarge, look = 'plain', badge, things = [] } = options;
  const width = Math.max(2.2, widthOf(lines, isLarge) + 0.1);
  // The lens gets its own place under the lines.
  const rows = badge === 'lens' ? [...lines, ''] : lines;
  const height = Math.max(2, rows.length * (isLarge === true ? 0.72 : 0.78) + 0.2);
  const corner: Thing['at'] =
    badge === 'lens' ? [width * 0.72, 0.35, 0.3] : [width, 0.1, height + 0.1];
  return scene(
    [{ at: [0, 0, 0], size: [width, 0.35, height], look, words: rows, isCode: true }],
    [
      ...message(options, [0.6, 0.2, height + 0.2], 8),
      ...(badge === undefined
        ? []
        : [
            {
              at: corner,
              kind: badge,
              step: 8,
            },
          ]),
      ...things,
    ],
    isLarge,
  );
}

/** A terminal with the command and its result. */
export const terminal = (lines: readonly string[], badge: ThingName): Scene =>
  page(lines, { look: 'dark', badge });

/** A few files, each with its name, and the lens that goes over them. */
export const files = (names: readonly string[], step = 6): Scene =>
  plate(
    names.map((name, index): Block => ({
      at: [index * 0.15, index * 1.1, 0],
      size: [2.5, 0.25, 2.1],
      words: [name, '', ''],
      isCode: true,
    })),
    { things: [{ at: [1.9, 2.45, 0.75], kind: 'lens', step }] },
  );

/** A question that stands on a block. */
export const asks = (question: string): Scene =>
  plate([{ ...key([0, 0, 0], [0, 0, 0.6], [1.5, 1.5, 1.2]), sign: 'question' }], {
    things: [{ at: [0.4, 0.9, 1.5], kind: 'agent', words: question, step: 8 }],
  });

/** What it looked at and dropped. */
export const ruledOut = (): Scene =>
  plate([{ at: [0, 0, 0], size: [1.5, 1.5, 1.5], look: 'open' }], {
    things: [{ at: [1.5, 1.5, 1.5], kind: 'out', step: 6 }],
  });

/** Findings from the most serious one to the smallest one. The larger, the worse. */
export const findings = (signs: readonly [Sign, Sign, Sign, Sign]): Scene[] =>
  signs.map((sign, index) => {
    const size = [2, 1.6, 1.3, 1][index] ?? 1;
    return plate([
      index === 0
        ? { ...key([0, 0, 0], [0, 0, 0.7], [size, size, size]), look: 'wrong', sign }
        : { at: [0, 0, 0], size: [size, size, size], sign },
    ]);
  });

/** Blocks that get smaller, the most important one first. */
export const falling = (first: Sign): Scene =>
  plate(
    [1.9, 1.4, 0.95, 0.5].map((size, index): Block => ({
      at: [index * 1.3, 0, 0],
      size: [1.1, 1, size],
      look: index === 0 ? 'wrong' : 'plain',
      ...(index === 0 ? { sign: first } : {}),
      from: [0, 0, 0.8],
      step: index * 4,
    })),
  );
