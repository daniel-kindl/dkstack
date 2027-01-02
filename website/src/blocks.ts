/**
 * The drawings of the website: blocks in one isometric view, with one light and one line.
 * A scene is a list of blocks. This file computes their order, their faces and the frame.
 */

import { SIGNS, THINGS, type Fill, type Sign, type ThingName } from './signs.ts';

/**
 * `plain` is the material, `key` is the part that matters, `wrong` is broken, `dark` is a tool or an
 * agent, and `open` is a part that is not there.
 */
export type Look = 'plain' | 'key' | 'wrong' | 'dark' | 'open';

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
  /** What is written on a face, one text for each line. All words have one size. */
  words?: string | readonly string[];
  /** Whether the words are code, which starts at the left. */
  isCode?: boolean;
  /** A sign on a face, in place of words. */
  sign?: Sign;
  /** The face with the words or the sign. Without it, the left one. */
  on?: Face['side'];
}

/** A flat thing that stands with the blocks, in front of them. */
export interface Thing {
  at: Point;
  /** A thing with its own shape, or a message that starts at its place. */
  kind: ThingName | 'you' | 'agent';
  /** The words of a message. */
  words?: string;
  step?: number;
}

/** Words on a picture, with a second line when there is a note. */
interface Label {
  at: Point;
  text: string;
  /** The second line, or more lines when it is long. */
  note?: string | readonly string[];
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
  things?: readonly Thing[];
  /** The size of the frame. The drawing is in its middle. Without it, the frame fits the drawing. */
  frame?: readonly [width: number, height: number];
  /** The length of one edge. Without it, the one of a wide picture. */
  unit?: number;
  /** What it shows, for a person who does not see it. */
  label?: string;
  /** The same picture for a phone. Without it, a phone shows a smaller one. */
  narrow?: Scene;
  /** Whether it is a picture of a skill, which fills its frame and has signs as large as it can. */
  isIcon?: boolean;
}

interface Face {
  d: string;
  side: 'top' | 'left' | 'right';
}

/** A line of words or a sign, with the matrix that lays it on its face. */
interface Mark {
  matrix: string;
  isEyes?: boolean;
  /** The path of a sign. */
  d?: string;
  text?: string;
  size?: number;
  isCode?: boolean;
}

interface DrawnThing {
  kind: Thing['kind'];
  x: number;
  y: number;
  style: string;
  shapes: readonly { d: string; fill: Fill }[];
  words?: string;
  /** The middle of the words, from its place. */
  middle: readonly [x: number, y: number];
}

interface DrawnBlock {
  look: Look;
  faces: readonly Face[];
  marks: readonly Mark[];
  /** The movement to its place, or undefined when it does not move. */
  motion: string | undefined;
}

interface Drawing {
  viewBox: string;
  width: number;
  blocks: readonly DrawnBlock[];
  floors: readonly string[];
  guides: readonly string[];
  things: readonly DrawnThing[];
  labels: readonly (Omit<Label, 'at' | 'step' | 'note'> & {
    x: number;
    y: number;
    style: string;
    notes: readonly string[];
  })[];
}

/** The length of an edge in a wide picture, and in a small one. */
export const LARGE = 40;
export const SMALL = 32;
/** The sizes in pixels. All pictures have the same ones, and the website shows them as they are. */
const SIGN = 30;
const WORDS = 15;
const CODE = 14;
/** The width of a letter in the words and in the code, at most, on average. */
export const LETTER = 8.4;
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

/** The words and the sign of a block, laid on their face. */
function marksOf(block: Block, unit: number, isIcon: boolean): Mark[] {
  const { words, sign, on = 'left', isCode = false } = block;
  const [x, y, z] = block.at;
  const [width, depth, height] = sizeOf(block);
  // The two directions of each face on the screen, its size and its middle.
  const { across, down, wide, high, middle } = {
    left: {
      across: [COS, 0.5],
      down: [0, 1],
      wide: width,
      high: height,
      middle: [x + width / 2, y + depth, z + height / 2] as const,
    },
    right: {
      across: [COS, -0.5],
      down: [0, 1],
      wide: depth,
      high: height,
      middle: [x + width, y + depth / 2, z + height / 2] as const,
    },
    top: {
      across: [COS, 0.5],
      down: [-COS, 0.5],
      wide: width,
      high: depth,
      middle: [x + width / 2, y + depth / 2, z + height] as const,
    },
  }[on];
  const [left, top] = project(middle, unit);
  const [ax = 0, ay = 0] = across;
  const [dx = 0, dy = 0] = down;
  const matrix = (scale: number, side: number, below: number): string => {
    const numbers = [ax * scale, ay * scale, dx * scale, dy * scale];
    const place = [left + ax * side + dx * below, top + ay * side + dy * below];
    return `matrix(${[...numbers.map((value) => value.toFixed(3)), ...place.map(text)].join(' ')})`;
  };
  if (sign !== undefined) {
    const room = Math.min(wide, high) * unit;
    // The eyes of an agent grow with it. All other signs have one size.
    if (sign === 'eyes') {
      return [{ d: SIGNS.eyes, matrix: matrix((room * 0.83) / 24, 0, 0), isEyes: true }];
    }
    if (!isIcon && room < SIGN) throw new Error(`The sign ${sign} is larger than its face.`);
    return [{ d: SIGNS[sign], matrix: matrix((isIcon ? room * 0.8 : SIGN) / 24, 0, 0) }];
  }
  const lines = words === undefined ? [] : typeof words === 'string' ? [words] : words;
  const part = lines.length === 0 ? 0 : (high * unit * (lines.length > 1 ? 0.9 : 1)) / lines.length;
  const size = isCode ? CODE : WORDS;
  for (const line of lines) {
    if (line.length * LETTER + 6 > wide * unit || part < size * 1.2) {
      throw new Error(`“${line}” is larger than its face.`);
    }
  }
  return lines.map((line, index) => ({
    text: line,
    size,
    isCode,
    matrix: matrix(
      1,
      isCode ? 8 - (wide * unit) / 2 : 0,
      (index - (lines.length - 1) / 2) * part + size * 0.34,
    ),
  }));
}

/** The box of a message: its left, its top, its width and its height. Its tail ends at its place. */
function messageBox(words: string): readonly [number, number, number, number] {
  return [-18, -50, words.length * 9 + 28, 36];
}

function drawThing(thing: Thing, unit: number): DrawnThing {
  const [x, y] = project(thing.at, unit);
  const { kind, words = '', step = 0 } = thing;
  const common = { kind, x, y, style: `--i: ${String(step)}` };
  if (kind !== 'you' && kind !== 'agent') {
    return { ...common, shapes: THINGS[kind][1], middle: [0, 0] };
  }
  const [left, top, width, height] = messageBox(words);
  const [right, bottom, r] = [left + width, top + height, 10];
  const d = `M${String(left + r)} ${String(top)}H${String(right - r)}a${String(r)} ${String(r)} 0 0 1 ${String(r)} ${String(r)}V${String(bottom - r)}a${String(r)} ${String(r)} 0 0 1 -${String(r)} ${String(r)}H8L0 0L-6 ${String(bottom)}H${String(left + r)}a${String(r)} ${String(r)} 0 0 1 -${String(r)} -${String(r)}V${String(top + r)}a${String(r)} ${String(r)} 0 0 1 ${String(r)} -${String(r)}Z`;
  return {
    ...common,
    words,
    shapes: [{ d, fill: 'paper' }],
    middle: [left + width / 2, top + height / 2 + 6],
  };
}

/** The corners of a thing on the screen, for the size of the drawing. */
function cornersOf({ at, kind, words = '' }: Thing, unit: number): (readonly [number, number])[] {
  const [x, y] = project(at, unit);
  if (kind === 'you' || kind === 'agent') {
    const [left, top, width] = messageBox(words);
    return [
      [x + left, y + top],
      [x + left + width, y],
    ];
  }
  const half = THINGS[kind][0];
  const [above, below] = kind === 'flag' ? [40, 0] : kind === 'cursor' ? [0, 29] : [half, half];
  const before = kind === 'flag' || kind === 'cursor' ? 0 : half;
  return [
    [x - before, y - above],
    [x + half, y + below],
  ];
}

function draw(block: Block, unit: number, isIcon: boolean): DrawnBlock {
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
    marks: marksOf(block, unit, isIcon),
    motion: block.from === undefined ? undefined : style(...project(block.from, unit)),
  };
}

/** The points on the screen that the frame goes around. */
function pointsOf(scene: Scene, unit: number): (readonly [number, number])[] {
  const points = scene.blocks.flatMap((block) => {
    const [x, y, z] = block.at;
    const [width, depth, height] = sizeOf(block);
    return [0, 1].flatMap((a) =>
      [0, 1].flatMap((b) =>
        [0, 1].map((c) => project([x + a * width, y + b * depth, z + c * height], unit)),
      ),
    );
  });
  // A letter of a label is at most 9.6 wide. Its line is 17 high, and each line of its note goes 22 under it.
  for (const { at, text: words, note = [], isBeside = false } of scene.labels ?? []) {
    const [x, y] = project(at, unit);
    const notes = [note].flat();
    const half = Math.max(words.length * 9.6, ...notes.map((line) => line.length * 8.4)) / 2;
    const middle = isBeside ? x + half : x;
    points.push([middle - half, y - 18], [middle + half, y + 6 + notes.length * 22]);
  }
  for (const [x, y, w, d] of scene.floors ?? []) {
    for (const a of [x, x + w]) points.push(project([a, y, 0], unit), project([a, y + d, 0], unit));
  }
  for (const thing of scene.things ?? []) points.push(...cornersOf(thing, unit));
  return points;
}

/** The box around a scene: its left, its top, its width and its height. */
function boxOf(scene: Scene, unit: number): readonly [number, number, number, number] {
  const points = pointsOf(scene, unit);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return [left, top, Math.max(...xs) - left, Math.max(...ys) - top];
}

/** The largest edge with which an icon fits its frame. */
function iconUnit(scene: Scene, [width, height]: readonly [number, number]): number {
  for (let unit = 60; unit > 0; unit -= 0.5) {
    const [, , wide, high] = boxOf(scene, unit);
    if (wide + 2 * MARGIN <= width && high + 2 * MARGIN <= height) return unit;
  }
  throw new Error('The things of an icon do not fit its frame.');
}

/** What an SVG needs to show a scene. */
export function drawScene(scene: Scene): Drawing {
  const { isIcon = false, frame } = scene;
  const unit = isIcon && frame !== undefined ? iconUnit(scene, frame) : (scene.unit ?? LARGE);
  const [left, top, wide, high] = boxOf(scene, unit);
  const [width, height] = scene.frame ?? [wide + 2 * MARGIN, high + 2 * MARGIN];
  if (wide + MARGIN > width || high + MARGIN > height) {
    throw new Error(`The drawing is ${text(wide)} by ${text(high)}, larger than its frame.`);
  }
  return {
    width: Math.round(width),
    viewBox: [left - (width - wide) / 2, top - (height - high) / 2, width, height]
      .map(text)
      .join(' '),
    blocks: inOrder(scene.blocks).map((block) => draw(block, unit, isIcon)),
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
    things: (scene.things ?? []).map((thing) => drawThing(thing, unit)),
    labels: (scene.labels ?? []).map(({ at, step = 0, note = [], ...label }) => {
      const [x, y] = project(at, unit);
      return { ...label, notes: [note].flat(), x, y, style: `--i: ${String(step)}` };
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
