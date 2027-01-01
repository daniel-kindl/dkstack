/** The pictures that come back on the pages: an agent, a file, a terminal, a test and a message. */
import type { Block, Look, Scene, Thing } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import type { Sign, ThingName } from '../signs.ts';

/** An agent: a dark block with two eyes. */
export const agent = (at: Block['at'], more: Partial<Block> = {}): Block => ({
  at,
  look: 'dark',
  sign: 'eyes',
  ...more,
});

/** One large block with a sign. */
export const one = (look: Look, sign: Sign, things: readonly Thing[] = []): Scene =>
  plate(
    [
      {
        at: [0, 0, 0],
        size: [1.7, 1.7, 1.7],
        look,
        sign,
        ...(look === 'key' ? { from: [0, 0, 0.8], step: 2 } : {}),
      },
    ],
    { unit: 38, things },
  );

/** Blocks with a word on each, in a level row. */
export function words(
  texts: readonly (string | { text: string; look?: Look; sign?: Sign })[],
  {
    width = 1.7,
    unit = 34,
    things = [],
  }: { width?: number; unit?: number; things?: readonly Thing[] } = {},
): Scene {
  const pitch = (width + 1.25) / 2;
  return plate(
    texts.map((entry, index): Block => {
      const {
        text,
        look = 'plain',
        sign,
      } = typeof entry === 'string'
        ? { text: entry, look: 'plain' as const, sign: undefined }
        : entry;
      return {
        at: [index * pitch, -index * pitch, 0],
        size: [width, 1, 1],
        look,
        ...(sign === undefined ? { words: text } : { sign }),
        from: [0, 0, 0.8],
        step: index * 4,
      };
    }),
    { unit, things },
  );
}

/** What a test wants and what it gets. */
export const verdict = (want: string, got: string): Scene => {
  const isPassing = want === got;
  return plate(
    [
      {
        at: [0, 0, 0],
        size: [2.6, 0.9, 1],
        words: got,
        look: isPassing ? 'plain' : 'key',
        from: [0, 0, 1],
        step: 6,
      },
      { at: [0, 0, -1.05], size: [2.6, 0.9, 1], words: want },
    ],
    { unit: 36, things: [{ at: [2.6, 0.3, 1.2], kind: isPassing ? 'pass' : 'fail', step: 12 }] },
  );
};

/** A terminal with the command and its result. */
export const terminal = (lines: readonly string[], badge?: ThingName): Scene =>
  plate([{ at: [0, 0, 0], size: [3.9, 0.35, 2.3], look: 'dark', words: lines, isCode: true }], {
    unit: 36,
    things: badge === undefined ? [] : [{ at: [3.9, 0.1, 2.45], kind: badge, step: 8 }],
  });

/** A few files, each with its name, and the lens that goes over them. */
export const files = (names: readonly string[], step = 6): Scene =>
  plate(
    names.map((name, index): Block => ({
      at: [index * 0.15, index * 1.1, 0],
      size: [2.5, 0.25, 2.1],
      words: [name, '', ''],
      isCode: true,
    })),
    { unit: 34, things: [{ at: [1.9, 2.45, 0.75], kind: 'lens', step }] },
  );

/** A question that stands on a block. */
export const asks = (question: string): Scene =>
  plate(
    [key([0, 0, 0], [0, 0, 0.6], [1.5, 1.5, 1.2])].map((block) => ({
      ...block,
      sign: 'question' as const,
    })),
    {
      unit: 36,
      things: [{ at: [0.4, 0.9, 1.5], kind: 'agent', words: question, step: 8 }],
    },
  );

/** What it looked at and dropped. */
export const ruledOut = (): Scene =>
  plate([{ at: [0, 0, 0], size: [1.7, 1.7, 1.7], look: 'open' }], {
    unit: 38,
    things: [{ at: [1.7, 1.7, 1.7], kind: 'fail', step: 6 }],
  });
