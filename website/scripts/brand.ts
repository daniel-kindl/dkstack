/**
 * Writes the mark, the favicon and the icon of each skill from the drawings of the website.
 * Run it with `npm run brand` after a change in `src/scenes.ts`. A test fails when a file is old.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { drawScene, type Look, type Scene } from '../src/blocks.ts';
import { mark, plates } from '../src/scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const INK = '#1E2833';
/** The top, the left and the right face of each look, as in `src/styles/blocks.css`. */
const FILLS: Readonly<Record<Look, readonly [string, string, string]>> = {
  plain: ['#FFFFFF', '#D3DADC', '#AEB9BD'],
  key: ['#FFC465', '#F6A623', '#D98208'],
  dark: ['#7F8D94', '#465462', '#323F4C'],
  open: ['none', 'none', 'none'],
};

/** A scene as SVG elements with their own colors, and its viewBox. */
export function elements(scene: Scene, line = 3): { viewBox: string; body: string } {
  const { viewBox, blocks, floors } = drawScene(scene);
  const body = blocks.map(({ look, faces }) => {
    const [top, left, right] = FILLS[look];
    const fills = { top, left, right };
    const dash = look === 'open' ? ' stroke-dasharray="7 7"' : '';
    return `<g${dash}>${faces.map(({ d, side }) => `<path d="${d}" fill="${fills[side]}"/>`).join('')}</g>`;
  });
  const ground = floors.map((d) => `<path d="${d}" fill="#EDF1F1" stroke="none"/>`);
  return {
    viewBox,
    body: `<g stroke="${INK}" stroke-width="${String(line)}" stroke-linejoin="round" stroke-linecap="round">${[...ground, ...body].join('')}</g>`,
  };
}

function file(title: string, scene: Scene, line?: number): string {
  const { viewBox, body } = elements(scene, line);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-labelledby="title">\n  <title id="title">${title}</title>\n  ${body}\n</svg>\n`;
}

/** The content of each file, by its path in the repository. */
export function brandFiles(): Map<string, string> {
  // The favicon is small, so its lines are thicker.
  const favicon = file('dkstack', { blocks: mark, frame: [212, 212] }, 9);
  const files = new Map([
    ['assets/brand/mark.svg', file('dkstack', { blocks: mark, frame: [212, 212] }, 6)],
    ['assets/brand/favicon.svg', favicon],
    ['website/public/favicon.svg', favicon],
  ]);
  for (const [skill, scene] of Object.entries(plates)) {
    files.set(`assets/brand/icons/${skill}.svg`, file(skill, scene));
  }
  return files;
}

if (import.meta.main) {
  mkdirSync(join(ROOT, 'assets/brand/icons'), { recursive: true });
  for (const [path, content] of brandFiles()) writeFileSync(join(ROOT, path), content);
}
