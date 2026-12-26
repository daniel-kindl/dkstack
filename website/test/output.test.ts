import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { BASE, DIST, ORIGIN, distFile } from './site.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const SKILL =
  /^https:\/\/github\.com\/daniel-kindl\/dkstack\/blob\/main\/skills\/([^/]+)\/SKILL\.md$/;

const html = (): string => readFileSync(join(DIST, 'index.html'), 'utf8');

function attributes(text: string, name: string): string[] {
  return [...text.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((match) => match[1] ?? '');
}

function meta(name: string): string | undefined {
  return new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html())?.[1];
}

void test('each file and anchor that the page names exists', () => {
  const page = html();
  const styles = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(join(DIST, file), 'utf8'));
  const names = [
    ...attributes(page, 'href'),
    ...attributes(page, 'src'),
    ...[page, ...styles].flatMap((text) =>
      [...text.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((match) => match[1] ?? ''),
    ),
  ];
  assert.ok(names.length > 10);
  for (const name of names) {
    if (name.startsWith('data:')) continue;
    const url = new URL(name, `${ORIGIN}${BASE}`);
    if (url.origin !== ORIGIN) continue;
    const file = distFile(url.pathname);
    assert.ok(file !== undefined && existsSync(file), `missing: ${name}`);
    if (url.hash !== '') assert.ok(page.includes(` id="${url.hash.slice(1)}"`), `missing: ${name}`);
  }
});

void test('a shared link has a title, a text and an image', () => {
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html())?.[1];
  assert.equal(canonical, `${ORIGIN}${BASE}`);
  assert.match(html(), /<title>dkstack[^<]+<\/title>/);
  assert.ok((meta('description') ?? '').length > 50);
  assert.equal(meta('twitter:card'), 'summary_large_image');

  const image = new URL(meta('og:image') ?? '');
  assert.equal(image.origin, ORIGIN);
  const png = readFileSync(distFile(image.pathname) ?? '');
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

void test('the page lists each skill of the repository once', () => {
  const skills = readdirSync(join(ROOT, 'skills')).sort();
  const listed = attributes(html(), 'href')
    .map((href) => SKILL.exec(href)?.[1])
    .filter((name) => name !== undefined)
    .sort();
  assert.deepEqual(listed, skills);
  assert.match(html(), new RegExp(`${String(skills.length)} skills\\.`));
});

void test('the install command is the command of the README', () => {
  const commands = [...html().matchAll(/<code data-command[^>]*>([^<]+)<\/code>/g)].map(
    (match) => match[1],
  );
  assert.equal(commands.length, 2);
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  for (const command of commands) assert.ok(readme.includes(`\n${String(command)}\n`));
});
