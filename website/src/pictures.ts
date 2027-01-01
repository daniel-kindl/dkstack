/** The parts of the pictures that are computed. */

/** The signs, each drawn around its middle in a box of 60. */
const SIGNS = {
  check: 'M-18 2L-5 15L19-13',
  play: 'M-12-18L18 0L-12 18Z',
  hand: 'M-14-20L-14 16L-4 7L4 22L11 18L4 4H17Z',
  again: 'M17-9A20 20 0 1 0 20 5M20-22V-7H5',
  undo: 'M-17-9A20 20 0 1 1-20 5M-20-22V-7H-5',
  lens: 'M7 7L21 21M10-5A15 15 0 1 1-20-5A15 15 0 1 1 10-5Z',
  lock: 'M-17-3H17V21H-17ZM-10-3V-11A10 10 0 0 1 10-11V-3',
  file: 'M-15-22H6L16-12V22H-15ZM-6-2H7M-6 9H7',
  pen: 'M-20 20L-15 4L10-21L21-10L-4 15Z',
  next: 'M-20 0H18M3-15L18 0L3 15',
  gap: 'M-18 0H18',
  eye: 'M-23 0Q0-26 23 0Q0 26-23 0ZM5 0A5 5 0 1 1-5 0A5 5 0 1 1 5 0Z',
} as const;

export type SignName = keyof typeof SIGNS;

/** The path of a sign. */
export function signPath(name: SignName): string {
  return SIGNS[name];
}

/** A box with a name or a value in it. */
export interface TagProps {
  x: number;
  y: number;
  w: number;
  h?: number;
  text: string;
  fill?: 'chalk' | 'graphite' | 'raised' | 'lime' | 'red' | 'muted' | 'none';
  /** The color of the edge. */
  edge?: string;
  isDashed?: boolean;
  /** A line goes through the text. */
  isOut?: boolean;
  isCode?: boolean;
  size?: number;
  /** It slides in from this far to the side or from above, and does not pop up. */
  dx?: number;
  dy?: number;
  /** The step at which it comes in. */
  i?: number;
}

/** What a tag needs for its elements. */
interface TagLook {
  rect: Readonly<Record<string, string | number | undefined>>;
  text: Readonly<Record<string, string | number>>;
  motion: 'pop' | 'slide';
  start: string;
  strike: { d: string; style: string } | undefined;
}

/** The look of a tag. */
export function tagLook(tag: TagProps): TagLook {
  const { x, y, w, h = 56, text, fill = 'chalk', edge = 'none', size = 28 } = tag;
  const { dx = 0, dy = 0, i = 0 } = tag;
  const middle = x + w / 2;
  const center = y + h / 2;
  const half = text.length * size * 0.29 + 10;
  const font = tag.isCode === true ? '; font-family: var(--mono); font-weight: 400' : '';
  const onLight = fill === 'none' ? 'currentcolor' : 'var(--graphite)';
  return {
    rect: {
      x,
      y,
      width: w,
      height: h,
      fill: fill === 'none' ? 'none' : `var(--${fill})`,
      stroke: edge,
      'stroke-dasharray': tag.isDashed === true ? '12 9' : undefined,
    },
    text: {
      x: middle,
      y: center + size * 0.35,
      fill: fill === 'graphite' || fill === 'raised' ? 'var(--chalk)' : onLight,
      style: `font-size: ${String(size)}px${font}`,
    },
    motion: dx === 0 && dy === 0 ? 'pop' : 'slide',
    start: `--i: ${String(i)}; --dx: ${String(dx)}px; --dy: ${String(dy)}px`,
    strike:
      tag.isOut === true
        ? {
            d: `M${String(middle - half)} ${String(center + 2)}H${String(middle + half)}`,
            style: `--i: ${String(i + 5)}`,
          }
        : undefined,
  };
}
