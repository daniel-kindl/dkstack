import { existsSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';

export const ORIGIN = 'https://daniel-kindl.github.io';
export const BASE = '/dkstack/';
export const DIST = join(import.meta.dirname, '..', 'dist');

const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** The file in `dist` that GitHub Pages serves for a path, or undefined for a path outside the site. */
export function distFile(path: string): string | undefined {
  if (!path.startsWith(BASE)) return undefined;
  const file = normalize(join(DIST, decodeURIComponent(path.slice(BASE.length))));
  if (!file.startsWith(DIST)) return undefined;
  return file === DIST || path.endsWith('/') ? join(file, 'index.html') : file;
}

/** Serves `dist` under the base path, as GitHub Pages does. */
export async function serve(): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    const file = distFile(new URL(request.url ?? '/', 'http://localhost').pathname);
    if (file === undefined || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response
      .writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
      .end(readFileSync(file));
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('The server has no port.');
  return { server, url: `http://127.0.0.1:${String(address.port)}${BASE}` };
}
