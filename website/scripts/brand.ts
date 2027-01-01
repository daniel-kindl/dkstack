/**
 * Writes all files of the brand from the drawings of the website: the mark, the logos, the headers,
 * the banner, the Cube, the icons and the pictures of the run. The lettering stays as it is.
 * Run it with `npm run brand` after a change in `src/scenes.ts`. A test fails when a file is old.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CUBE_VIEW, MOODS, cubeBody, type Mood } from '../src/cube.ts';
import { drawScene, type Look, type Scene } from '../src/blocks.ts';
import type { Fill } from '../src/signs.ts';
import { mark, plates, run } from '../src/scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
/** The colors, as in `src/styles/global.css`. */
const INK = '#10161D';
const PAGE = '#141B23';
const BAND = '#1B242E';
const GROUND = '#2B3744';
const LIGHT = '#AEB9BD';
/** The top, the left and the right face of each look, as in `src/styles/blocks.css`. */
const FILLS: Readonly<Record<Look, readonly [string, string, string]>> = {
  plain: ['#FFFFFF', '#D3DADC', '#AEB9BD'],
  key: ['#8FF0B4', '#3DD68C', '#1FA565'],
  wrong: ['#FFC465', '#F6A623', '#D98208'],
  dark: ['#7F8D94', '#465462', '#323F4C'],
  open: [BAND, BAND, BAND],
};

/** The fills of the things, as in `src/styles/blocks.css`. */
const THING_FILLS: Readonly<Record<Fill, string>> = {
  paper: 'fill="#FFFFFF"',
  glass: 'fill="#FFFFFF" fill-opacity="0.45" stroke-width="5"',
  key: 'fill="#3DD68C"',
  wrong: 'fill="#F6A623"',
  none: 'fill="none"',
};

/** A scene as SVG elements with their own colors, and its viewBox. */
function elements(scene: Scene, line = 3): { viewBox: string; body: string } {
  const { viewBox, blocks, floors, guides, things } = drawScene(scene);
  const body = blocks.map(({ look, faces, marks }) => {
    const [top, left, right] = FILLS[look];
    const fills = { top, left, right };
    // An icon has signs only. Words need the font of the website.
    const signs = marks.flatMap(({ d, matrix, isEyes }) =>
      d === undefined
        ? []
        : [
            `<path d="${d}" transform="${matrix}" fill="none" stroke="${look === 'dark' || look === 'open' ? '#FFFFFF' : INK}" stroke-width="${isEyes === true ? '4.2' : '3.2'}"/>`,
          ],
    );
    const dash = look === 'open' ? ` stroke="${LIGHT}" stroke-dasharray="7 7"` : '';
    return `<g${dash}>${faces.map(({ d, side }) => `<path d="${d}" fill="${fills[side]}"/>`).join('')}</g>${signs.join('')}`;
  });
  const standing = things.map(({ kind, x, y, shapes }) => {
    const paths = shapes.map(({ d, fill }) => {
      const handle = kind === 'lens' && fill === 'none' ? ' stroke="#7F8D94" stroke-width="8"' : '';
      return `<path d="${d}" ${THING_FILLS[fill]}${handle}/>`;
    });
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${paths.join('')}</g>`;
  });
  const ground = floors.map((d) => `<path d="${d}" fill="${GROUND}" stroke="none"/>`);
  const places = guides.map(
    (d) => `<path d="${d}" fill="none" stroke="${LIGHT}" stroke-dasharray="1 8"/>`,
  );
  return {
    viewBox,
    body: `<g stroke="${INK}" stroke-width="${String(line)}" stroke-linejoin="round" stroke-linecap="round">${[...ground, ...body, ...places, ...standing].join('')}</g>`,
  };
}

function file(title: string, scene: Scene, line?: number): string {
  const { viewBox, body } = elements(scene, line);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-labelledby="title">\n  <title id="title">${title}</title>\n  ${body}\n</svg>\n`;
}

/** A scene on a dark tile, so that it looks the same on a light and on a dark page. */
function tile(title: string, scene: Scene): string {
  const { viewBox, body } = elements(scene, 2.5);
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(' ').map(Number);
  // The space keeps a tall drawing away from the edge of its tile.
  const space = 14;
  const box = [x - space, y - space, width + 2 * space, height + 2 * space].map(String);
  const edge = `x="${String(x - space + 1.5)}" y="${String(y - space + 1.5)}" width="${String(width + 2 * space - 3)}" height="${String(height + 2 * space - 3)}" rx="14"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" role="img" aria-labelledby="title">\n  <title id="title">${title}</title>\n  <rect ${edge} fill="${BAND}" stroke="#3A4856" stroke-width="2"/>\n  ${body}\n</svg>\n`;
}

/** The styles of the Cube, without the comments. */
const CUBE_STYLE = readFileSync(join(import.meta.dirname, '../src/styles/cube.css'), 'utf8')
  .replaceAll(/\/\*[^*]*\*\//g, '')
  .replaceAll(/\s+/g, ' ');

/** The Cube in a mood. It moves, also as an image in a README. */
const cube = (mood: Mood): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CUBE_VIEW}" role="img" aria-labelledby="title">\n  <title id="title">The Cube, ${mood}</title>\n  <style>${CUBE_STYLE}</style>\n  <g class="cube ${mood}">${cubeBody(mood)}</g>\n</svg>\n`;

/** The lettering of a file: its last paths, which are outlines. A new color replaces the old one. */
function lettering(path: string, color: string): string {
  const paths = readFileSync(join(ROOT, path), 'utf8').match(
    /^ {2}<path fill="#\w+" d="[^"]+"\/>$/gm,
  );
  if (paths === null) throw new Error(`${path} has no lettering.`);
  return paths.map((line) => line.replace(/fill="#\w+"/, `fill="${color}"`)).join('\n');
}

interface Sheet {
  title: string;
  size: readonly [width: number, height: number];
  /** The color of the ground. Without it, the file is transparent. */
  ground?: { fill: string; radius: number; floor: string };
  mark: readonly [x: number, y: number, scale: number];
  /** The large Cube. */
  cube?: readonly [x: number, y: number, scale: number];
  color: string;
  isMono?: boolean;
}

/** A logo, a header or the banner: the mark, the lettering and, on a ground, the Cube. */
function sheet(path: string, options: Sheet): string {
  const { title, size, ground, mark: place, cube: large, color, isMono = false } = options;
  const [width, height] = size.map(String);
  const at = ([x, y, scale]: readonly [number, number, number]): string =>
    `transform="translate(${String(x)} ${String(y)}) scale(${String(scale)})"`;
  const own = elements(mark, 6).body;
  // In one color, the faces are empty and only the lines stay.
  const body = isMono
    ? own
        .replaceAll(/fill="#\w+"/g, 'fill="none"')
        .replaceAll(/stroke="#\w+"/g, `stroke="${color}"`)
    : own;
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}" role="img" aria-labelledby="title">`,
    `  <title id="title">${title}</title>`,
    ...(ground === undefined
      ? []
      : [
          `  <rect width="${String(width)}" height="${String(height)}" rx="${String(ground.radius)}" fill="${ground.fill}"/>`,
        ]),
    ...(large === undefined || ground === undefined
      ? []
      : [
          `  <style>${CUBE_STYLE}</style>`,
          `  <g ${at(large)}><g class="cube rest" style="--ground: ${ground.floor}">${cubeBody('rest')}</g></g>`,
        ]),
    `  <g ${at(place)}>${body}</g>`,
    lettering(path, color),
    '</svg>',
  ];
  return `${lines.join('\n')}\n`;
}

const LOGO = { title: 'dkstack', size: [612, 160], mark: [80, 80, 0.7547] } as const;
const HEADER = {
  title: 'dkstack. Skills for AI coding agents.',
  size: [1280, 360],
  mark: [116, 132, 0.566],
  cube: [1040, 218, 1.1],
} as const;

/** The logos, the headers and the banner. */
const SHEETS: Readonly<Record<string, Sheet>> = {
  'logo-dark': { ...LOGO, color: '#FFFFFF' },
  'logo-light': { ...LOGO, color: INK },
  'logo-mono': { ...LOGO, color: INK, isMono: true },
  'header-dark': {
    ...HEADER,
    ground: { fill: PAGE, radius: 24, floor: GROUND },
    color: '#FFFFFF',
  },
  'header-light': {
    ...HEADER,
    ground: { fill: '#FFFFFF', radius: 24, floor: '#E3E9EA' },
    color: INK,
  },
  banner: {
    title: 'dkstack. For when your agent says it’s done and it isn’t.',
    size: [1280, 640],
    ground: { fill: PAGE, radius: 0, floor: GROUND },
    mark: [98, 90, 0.3585],
    cube: [965, 400, 2],
    color: '#FFFFFF',
  },
};

/** All icons on one sheet, in six columns. */
function iconSheet(): string {
  const icons = Object.values(plates).map((scene, index) => {
    const { viewBox, body } = elements(scene);
    const [left = 0, top = 0, width = 0, height = 0] = viewBox.split(' ').map(Number);
    // The middle of the icon goes to the middle of its place.
    const scale = 0.7;
    const x = 115 + (index % 6) * 210 - (left + width / 2) * scale;
    const y = 105 + Math.floor(index / 6) * 170 - (top + height / 2) * scale;
    return `  <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${String(scale)})">${body}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-labelledby="title">\n  <title id="title">The icon of each skill.</title>\n  <rect width="1280" height="720" fill="${PAGE}"/>\n${icons.join('\n')}\n</svg>\n`;
}

/** The content of each file, by its path in the repository. */
export function brandFiles(): Map<string, string> {
  // The favicon is small, so its lines are thicker.
  const favicon = file('dkstack', mark, 9);
  const files = new Map([
    ['assets/brand/mark.svg', file('dkstack', mark, 6)],
    ['assets/brand/favicon.svg', favicon],
    ['website/public/favicon.svg', favicon],
    ['assets/brand/icon-sheet.svg', iconSheet()],
  ]);
  for (const [name, options] of Object.entries(SHEETS)) {
    const path = `assets/brand/${name}.svg`;
    files.set(path, sheet(path, options));
  }
  for (const mood of MOODS) files.set(`assets/brand/cube/${mood}.svg`, cube(mood));
  for (const [skill, scene] of Object.entries(plates)) {
    files.set(`assets/brand/icons/${skill}.svg`, file(skill, scene));
  }
  for (const [moment, scene] of Object.entries(run)) {
    files.set(`assets/brand/run/${moment}.svg`, tile(moment, scene));
  }
  return files;
}

if (import.meta.main) {
  for (const folder of ['cube', 'icons', 'run']) {
    mkdirSync(join(ROOT, 'assets/brand', folder), { recursive: true });
  }
  for (const [path, content] of brandFiles()) writeFileSync(join(ROOT, path), content);
}
