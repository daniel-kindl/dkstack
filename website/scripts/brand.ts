/**
 * Writes the mark, the favicon, the icon of each skill and the pictures of the run in the README,
 * from the drawings of the website.
 * Run it with `npm run brand` after a change in `src/scenes.ts`. A test fails when a file is old.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { drawScene, type Look, type Scene } from '../src/blocks.ts';
import type { Fill } from '../src/signs.ts';
import { mark, plates, run } from '../src/scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const INK = '#1E2833';
/** The top, the left and the right face of each look, as in `src/styles/blocks.css`. */
const FILLS: Readonly<Record<Look, readonly [string, string, string]>> = {
  plain: ['#FFFFFF', '#D3DADC', '#AEB9BD'],
  key: ['#FFC465', '#F6A623', '#D98208'],
  dark: ['#7F8D94', '#465462', '#323F4C'],
  open: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
};

/** The fills of the things, as in `src/styles/blocks.css`. */
const THING_FILLS: Readonly<Record<Fill, string>> = {
  paper: 'fill="#FFFFFF"',
  glass: 'fill="#FFFFFF" fill-opacity="0.45" stroke-width="5"',
  key: 'fill="#F6A623"',
  ink: `fill="${INK}"`,
  none: 'fill="none"',
  light: 'fill="none" stroke="#FFFFFF"',
};

/** A scene as SVG elements with their own colors, and its viewBox. */
function elements(scene: Scene, line = 3): { viewBox: string; body: string } {
  const { viewBox, blocks, floors, guides, things } = drawScene(scene);
  const body = blocks.map(({ look, faces, marks }) => {
    const [top, left, right] = FILLS[look];
    const fills = { top, left, right };
    // An icon has signs only. Words need the font of the website.
    const signs = marks.flatMap(({ d, matrix }) =>
      d === undefined
        ? []
        : [
            `<path d="${d}" transform="${matrix}" fill="none" stroke="${look === 'dark' ? '#FFFFFF' : INK}" stroke-width="3.2"/>`,
          ],
    );
    const dash = look === 'open' ? ' stroke-dasharray="7 7"' : '';
    return `<g${dash}>${faces.map(({ d, side }) => `<path d="${d}" fill="${fills[side]}"/>`).join('')}</g>${signs.join('')}`;
  });
  const standing = things.map(({ kind, x, y, shapes }) => {
    const paths = shapes.map(({ d, fill }) => {
      const handle = kind === 'lens' && fill === 'none' ? ' stroke-width="8"' : '';
      return `<path d="${d}" ${THING_FILLS[fill]}${handle}/>`;
    });
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${paths.join('')}</g>`;
  });
  const ground = floors.map((d) => `<path d="${d}" fill="#EDF1F1" stroke="none"/>`);
  const places = guides.map((d) => `<path d="${d}" fill="none" stroke-dasharray="1 8"/>`);
  return {
    viewBox,
    body: `<g stroke="${INK}" stroke-width="${String(line)}" stroke-linejoin="round" stroke-linecap="round">${[...ground, ...body, ...places, ...standing].join('')}</g>`,
  };
}

function file(title: string, scene: Scene, line?: number): string {
  const { viewBox, body } = elements(scene, line);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-labelledby="title">\n  <title id="title">${title}</title>\n  ${body}\n</svg>\n`;
}

/** A scene on a white tile, so that its dark and dashed lines also show on a dark page. */
function tile(title: string, scene: Scene): string {
  const { viewBox, body } = elements(scene, 2.5);
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(' ').map(Number);
  // The space keeps a tall drawing away from the edge of its tile.
  const space = 14;
  const box = [x - space, y - space, width + 2 * space, height + 2 * space].map(String);
  const edge = `x="${String(x - space + 1.5)}" y="${String(y - space + 1.5)}" width="${String(width + 2 * space - 3)}" height="${String(height + 2 * space - 3)}" rx="14"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" role="img" aria-labelledby="title">\n  <title id="title">${title}</title>\n  <rect ${edge} fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>\n  ${body}\n</svg>\n`;
}

/** The content of each file, by its path in the repository. */
export function brandFiles(): Map<string, string> {
  // The favicon is small, so its lines are thicker.
  const favicon = file('dkstack', mark, 9);
  const files = new Map([
    ['assets/brand/mark.svg', file('dkstack', mark, 6)],
    ['assets/brand/favicon.svg', favicon],
    ['website/public/favicon.svg', favicon],
  ]);
  for (const [skill, scene] of Object.entries(plates)) {
    files.set(`assets/brand/icons/${skill}.svg`, file(skill, scene));
  }
  for (const [moment, scene] of Object.entries(run)) {
    files.set(`assets/brand/run/${moment}.svg`, tile(moment, scene));
  }
  return files;
}

if (import.meta.main) {
  for (const folder of ['icons', 'run']) {
    mkdirSync(join(ROOT, 'assets/brand', folder), { recursive: true });
  }
  for (const [path, content] of brandFiles()) writeFileSync(join(ROOT, path), content);
}
