/** The signs on the blocks, and the things that stand with them. Each is drawn around its middle. */

/** Lines in a box of 24. */
export const SIGNS = {
  alert: 'M0 -9V3M0 9V9.1',
  bug: 'M0 -5A5 6 0 0 1 5 1V3A5 6 0 0 1 -5 3V1A5 6 0 0 1 0 -5ZM0 -5V9M-5 2H-10M5 2H10M-4 -2L-9 -6M4 -2L9 -6M-4 6L-9 10M4 6L9 10M-2 -5L-4 -10M2 -5L4 -10',
  check: 'M-8 1L-2 7L9 -6',
  clock: 'M9 0A9 9 0 1 1 -9 0A9 9 0 1 1 9 0M0 -5V0L4 2',
  eye: 'M-10 0C-6 -7 6 -7 10 0C6 7 -6 7 -10 0ZM2.5 0A2.5 2.5 0 1 1 -2.5 0A2.5 2.5 0 1 1 2.5 0',
  eyes: 'M-5 -3V3M5 -3V3',
  flag: 'M-6 10V-9L7 -5L-6 0',
  lens: 'M4 -2A6 6 0 1 1 -8 -2A6 6 0 1 1 4 -2M2.5 2.5L9 9',
  lock: 'M-7 -1H7V9H-7ZM-4.5 -1V-4.5A4.5 4.5 0 0 1 4.5 -4.5V-1',
  minus: 'M-8 0H8',
  offline: 'M-9 -3A13 13 0 0 1 9 -3M-5 1.5A7.5 7.5 0 0 1 5 1.5M0 6.5V6.6M-8 9L8 -9',
  pen: 'M-10 10L-8.3 4.7L6.5 -10.1L10.1 -6.5L-4.7 8.3ZM3 -6.6L6.6 -3',
  plus: 'M0 -8V8M-8 0H8',
  prompt: 'M-9 -5L-3 0L-9 5M0 6H9',
  question: 'M-5.5 -5A5.5 5.5 0 1 1 2.5 0.2C0.6 1.2 0 2 0 4M0 9V9.1',
  undo: 'M-8 -3H3A5.5 5.5 0 0 1 3 8H-3M-8 -3L-3 -8M-8 -3L-3 2',
} as const;

export type Sign = keyof typeof SIGNS;

/** The fill of a shape. `none` is a line. */
export type Fill = 'paper' | 'glass' | 'key' | 'wrong' | 'none';

interface Shape {
  d: string;
  fill: Fill;
}

const disc = (radius: number): string => {
  const r = String(radius);
  return `M${r} 0A${r} ${r} 0 1 1 -${r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
};

/** Things with their own shapes, in pixels. The first number is half of their width and height. */
export const THINGS = {
  /** The pointer of a mouse. Its tip is the middle. */
  cursor: [26, [{ d: 'M0 0V25L6 19.5L10.5 29L15.5 26.5L11 17.5H19Z', fill: 'paper' }]],
  lens: [
    27,
    [
      { d: 'M11 11L25 25', fill: 'none' },
      { d: disc(16), fill: 'glass' },
    ],
  ],
  clock: [
    21,
    [
      { d: disc(18), fill: 'paper' },
      { d: 'M0 -11V0L7 4', fill: 'none' },
    ],
  ],
  pass: [
    17,
    [
      { d: disc(15), fill: 'key' },
      { d: 'M-6.5 0.5L-2 5L7 -4.5', fill: 'none' },
    ],
  ],
  fail: [
    17,
    [
      { d: disc(15), fill: 'wrong' },
      { d: 'M-5 -5L5 5M5 -5L-5 5', fill: 'none' },
    ],
  ],
  /** Ruled out or refused. Nothing is broken, so it has no color. */
  out: [
    17,
    [
      { d: disc(15), fill: 'paper' },
      { d: 'M-5 -5L5 5M5 -5L-5 5', fill: 'none' },
    ],
  ],
  question: [
    17,
    [
      { d: disc(15), fill: 'paper' },
      { d: 'M-4 -4A4 4 0 1 1 1.5 -0.3C0.3 0.3 0 1 0 2M0 7V7.1', fill: 'none' },
    ],
  ],
  undo: [
    17,
    [
      { d: disc(15), fill: 'paper' },
      { d: 'M-7 -2H2A4 4 0 0 1 2 6H-2M-7 -2L-3.5 -5.5M-7 -2L-3.5 1.5', fill: 'none' },
    ],
  ],
  flag: [
    24,
    [
      { d: 'M0 0V-40', fill: 'none' },
      { d: 'M0 -40L24 -32L0 -22Z', fill: 'key' },
    ],
  ],
} as const satisfies Record<string, readonly [number, readonly Shape[]]>;

export type ThingName = keyof typeof THINGS;
