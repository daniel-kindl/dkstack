/**
 * The Cube, the mascot of dkstack: one green block with a face on its left side. The website and the
 * files for the README draw it from here. Its motion is in `src/styles/cube.css`.
 */
import { drawScene } from './blocks.ts';

export const MOODS = ['rest', 'thinking', 'working', 'stuck', 'done', 'asking'] as const;
export type Mood = (typeof MOODS)[number];

const UNIT = 50;
const SIZE = 1.8;
const COS = Math.cos(Math.PI / 6);

/** The eyes in a box of 24, on the left face. */
const EYES: Readonly<Record<'open' | 'happy' | 'shut', readonly [left: string, right: string]>> = {
  open: ['M-5 -3V3', 'M5 -3V3'],
  happy: ['M-7.5 1.5L-5 -2L-2.5 1.5', 'M2.5 1.5L5 -2L7.5 1.5'],
  shut: ['M-7 -2.6L-3.4 0L-7 2.6', 'M7 -2.6L3.4 0L7 2.6'],
};

const FACE: Readonly<Record<Mood, keyof typeof EYES>> = {
  rest: 'open',
  thinking: 'open',
  working: 'open',
  stuck: 'shut',
  done: 'happy',
  asking: 'open',
};

/** The square of the drawing, with room for a jump and for the ground. */
export const CUBE_VIEW = '-130 -172 260 260';

/** The Cube as SVG elements. Their colors come from `cube.css`. */
export function cubeBody(mood: Mood): string {
  const at = -SIZE / 2;
  const { blocks } = drawScene({
    unit: UNIT,
    blocks: [{ at: [at, at, 0], size: [SIZE, SIZE, SIZE] }],
  });
  const faces = blocks
    .flatMap((block) => block.faces)
    .map(({ d, side }) => `<path class="${side}" d="${d}"/>`);
  // The left face: its middle, and how its plane lies on the screen.
  const x = (-SIZE / 2) * COS * UNIT;
  const y = (SIZE / 4 - SIZE / 2) * UNIT;
  const plane = `matrix(${[COS, 0.5, 0, 1, x, y].map((value) => value.toFixed(3)).join(' ')})`;
  const eyes = EYES[FACE[mood]].map((d) => `<path d="${d}"/>`);
  const reach = (1.5 * UNIT).toFixed(1);
  const ground = `M0 -${reach}L${(3 * COS * UNIT).toFixed(1)} 0L0 ${reach}L-${(3 * COS * UNIT).toFixed(1)} 0Z`;
  return [
    `<path class="cube-ground" d="${ground}"/>`,
    `<g class="cube-body">${faces.join('')}`,
    `<g transform="${plane}"><g class="cube-look"><g class="cube-eyes" transform="scale(3.1)">${eyes.join('')}</g></g></g>`,
    '</g>',
  ].join('');
}
