/**
 * The drawings of the website: blocks in one isometric view, with one light and one line.
 * A scene is a list of blocks. This file computes their order, their faces and the frame.
 */

/** `plain` is the material, `key` is the part that matters, `open` is a part that is not there. */
export type Look = 'plain' | 'key' | 'dark' | 'open';

type Point = readonly [x: number, y: number, z: number];

export interface Block {
  /** The corner at the back. x goes down to the right, y goes down to the left and z goes up. */
  at: Point;
  /** The size along x, y and z. */
  size?: Point;
  look?: Look;
  /** Where it comes from, seen from the place where it ends. */
  from?: Point;
  /** The step at which it comes in. */
  step?: number;
}

/** Words on a picture, with a second line when there is a note. */
interface Label {
  at: Point;
  text: string;
  note?: string;
  step?: number;
  /** The text starts at its place. Without it, the place is the middle of the text. */
  isBeside?: boolean;
}

export interface Scene {
  blocks: readonly Block[];
  /** The ground under the blocks: a corner at the back, and the size along x and y. */
  floors?: readonly (readonly [x: number, y: number, width: number, depth: number])[];
  /** Dashed lines that show where a block goes. */
  guides?: readonly (readonly [from: Point, to: Point])[];
  labels?: readonly Label[];
  /** The size of the frame. The drawing is in its middle. Without it, the frame fits the drawing. */
  frame?: readonly [width: number, height: number];
  /** The length of one edge. */
  unit?: number;
}

interface Face {
  d: string;
  side: 'top' | 'left' | 'right';
}

export interface DrawnBlock {
  look: Look;
  faces: readonly Face[];
  /** The movement to its place, or undefined when it does not move. */
  motion: string | undefined;
}

interface Drawing {
  viewBox: string;
  blocks: readonly DrawnBlock[];
  floors: readonly string[];
  guides: readonly string[];
  labels: readonly (Omit<Label, 'at' | 'step'> & { x: number; y: number; style: string })[];
}

const UNIT = 50;
const MARGIN = 6;
const COS = Math.cos(Math.PI / 6);

const project = ([x, y, z]: Point, unit: number): readonly [number, number] => [
  (x - y) * COS * unit,
  ((x + y) / 2 - z) * unit,
];

const text = (value: number): string => String(Math.round(value * 10) / 10);

const path = (points: readonly Point[], unit: number): string =>
  `M${points.map((point) => project(point, unit).map(text).join(' ')).join('L')}Z`;

const sizeOf = (block: Block): Point => block.size ?? [1, 1, 1];

/** Whether the first block is behind, beside or under the second one, so that it is drawn first. */
function isBehind(one: Block, other: Block): boolean {
  const size = sizeOf(one);
  return one.at.some((start, axis) => start + (size[axis] ?? 0) <= (other.at[axis] ?? 0) + 1e-6);
}

/** The blocks from the back to the front. The blocks of a scene do not overlap. */
export function inOrder(blocks: readonly Block[]): Block[] {
  const left = [...blocks];
  const order: Block[] = [];
  while (left.length > 0) {
    const index = left.findIndex((block) =>
      left.every((other) => other === block || isBehind(block, other) || !isBehind(other, block)),
    );
    if (index < 0) throw new Error('The blocks of a scene go around in a circle.');
    order.push(...left.splice(index, 1));
  }
  return order;
}

function draw(block: Block, unit: number): DrawnBlock {
  const [x, y, z] = block.at;
  const [width, depth, height] = sizeOf(block);
  const [right, front, top] = [x + width, y + depth, z + height];
  const corners: Record<Face['side'], readonly Point[]> = {
    top: [
      [x, y, top],
      [right, y, top],
      [right, front, top],
      [x, front, top],
    ],
    left: [
      [x, front, top],
      [right, front, top],
      [right, front, z],
      [x, front, z],
    ],
    right: [
      [right, y, top],
      [right, front, top],
      [right, front, z],
      [right, y, z],
    ],
  };
  const style = (dx: number, dy: number): string =>
    `--dx: ${text(dx)}px; --dy: ${text(dy)}px; --i: ${String(block.step ?? 0)}`;
  return {
    look: block.look ?? 'plain',
    faces: (['top', 'left', 'right'] as const).map((side) => ({
      side,
      d: path(corners[side], unit),
    })),
    motion: block.from === undefined ? undefined : style(...project(block.from, unit)),
  };
}

/** What an SVG needs to show a scene. */
export function drawScene(scene: Scene): Drawing {
  const unit = scene.unit ?? UNIT;
  const points = scene.blocks.flatMap((block) => {
    const [x, y, z] = block.at;
    const [width, depth, height] = sizeOf(block);
    return [0, 1].flatMap((a) =>
      [0, 1].flatMap((b) =>
        [0, 1].map((c) => project([x + a * width, y + b * depth, z + c * height], unit)),
      ),
    );
  });
  // A letter of a label is at most 11 wide. Its line is 20 high, and its note goes 24 under it.
  for (const { at, text: words, note = '', isBeside = false } of scene.labels ?? []) {
    const [x, y] = project(at, unit);
    const half = Math.max(words.length * 11, note.length * 8.6) / 2;
    const middle = isBeside ? x + half : x;
    points.push([middle - half, y - 18], [middle + half, y + (note === '' ? 6 : 30)]);
  }
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const [width, height] = scene.frame ?? [wide + 2 * MARGIN, high + 2 * MARGIN];
  if (wide + MARGIN > width || high + MARGIN > height) {
    throw new Error(`The drawing is ${text(wide)} by ${text(high)}, larger than its frame.`);
  }
  return {
    viewBox: [left - (width - wide) / 2, top - (height - high) / 2, width, height]
      .map(text)
      .join(' '),
    blocks: inOrder(scene.blocks).map((block) => draw(block, unit)),
    floors: (scene.floors ?? []).map(([x, y, w, d]) =>
      path(
        [
          [x, y, 0],
          [x + w, y, 0],
          [x + w, y + d, 0],
          [x, y + d, 0],
        ],
        unit,
      ),
    ),
    guides: (scene.guides ?? []).map(
      (ends) => `M${ends.map((end) => project(end, unit).map(text).join(' ')).join('L')}`,
    ),
    labels: (scene.labels ?? []).map(({ at, step = 0, ...label }) => {
      const [x, y] = project(at, unit);
      return { ...label, x, y, style: `--i: ${String(step)}` };
    }),
  };
}

/** A solid group of blocks of one size, without the places that the filter drops. */
export function group(
  [width, depth, height]: Point,
  change: (x: number, y: number, z: number) => Partial<Block> | undefined = () => ({}),
): Block[] {
  const blocks: Block[] = [];
  for (let z = 0; z < height; z += 1) {
    for (let x = 0; x < width; x += 1) {
      for (let y = 0; y < depth; y += 1) {
        const more = change(x, y, z);
        if (more !== undefined) blocks.push({ at: [x, y, z], ...more });
      }
    }
  }
  return blocks;
}
