import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { serve } from './site.ts';

const SKILLS = join(import.meta.dirname, '..', '..', 'skills');
const PANELS = 7;
// Phones with and without the browser bars, a phone on its side, tablets and desktops.
const SIZES: readonly (readonly [number, number])[] = [
  [320, 568],
  [320, 640],
  [320, 1200],
  [345, 1200],
  [360, 640],
  [375, 600],
  [412, 700],
  [600, 600],
  [390, 664],
  [390, 844],
  [667, 375],
  [768, 1024],
  [859, 700],
  [860, 600],
  [860, 700],
  [860, 1200],
  [1024, 640],
  [1280, 600],
  [1440, 900],
  [1920, 1080],
  [2560, 1300],
];

let browser: Browser;
let server: Server;
let url: string;

before(async () => {
  ({ server, url } = await serve());
  // CI uses the Chrome of the runner image. Without CHROME, Playwright uses its own Chromium.
  const chrome = process.env['CHROME'];
  browser = await chromium.launch(chrome === undefined ? {} : { executablePath: chrome });
});

after(async () => {
  await browser.close();
  server.close();
});

async function open(
  width: number,
  height: number,
  more: BrowserContextOptions = {},
): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height }, ...more });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function frame(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );
}

/** Scrolls to the place where one moment of the run holds still. */
async function rest(page: Page, index: number): Promise<void> {
  await page.evaluate(
    ([at, last]) => {
      const run = document.querySelector<HTMLElement>('[data-run]');
      const stage = document.querySelector<HTMLElement>('[data-stage]');
      if (run === null || stage === null) throw new Error('The page has no run.');
      window.scrollTo(0, ((run.offsetHeight - stage.offsetHeight) * at) / last);
    },
    [index, PANELS - 1] as const,
  );
  await frame(page);
}

/** The text that the window or its own panel cuts off. */
function cutOff(page: Page, scope: string): Promise<string[]> {
  return page.evaluate((selector) => {
    const found = new Set<string>();
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) found.add('the page scrolls sideways');
    for (const root of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode.textContent?.trim() ?? '';
        const parent = walker.currentNode.parentElement;
        if (text === '' || parent === null || parent.closest('script, style, title') !== null)
          continue;
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        const session = parent.closest('[data-session]')?.getBoundingClientRect();
        const panel = parent.closest('[data-panel]')?.getBoundingClientRect();
        for (const box of range.getClientRects()) {
          const bottom = Math.min(session?.bottom ?? Infinity, panel?.bottom ?? Infinity);
          const right = Math.min(session?.right ?? Infinity, width);
          if (box.left < 0 || box.right > right + 0.5 || box.bottom > bottom + 0.5) {
            found.add(`cut off: ${text.slice(0, 40)}`);
          }
        }
      }
      const session = root.querySelector('[data-session]')?.getBoundingClientRect();
      const title = root.querySelector('[data-value]');
      const headline = root.querySelector('h1, h2');
      if (session !== undefined && headline !== null) {
        // The box can be lower than its text, so the height comes from the content.
        const { right, top } = headline.getBoundingClientRect();
        if (right > session.left && top + headline.scrollHeight > session.top) {
          found.add('the headline is under the session');
        }
      }
      if (session !== undefined && title !== null) {
        const range = document.createRange();
        range.selectNodeContents(title);
        // The line box is higher than the letters, so the height comes from the element.
        const { right } = range.getBoundingClientRect();
        const { bottom } = title.getBoundingClientRect();
        if (right > session.left && bottom > session.top)
          found.add('the value is under the session');
      }
    }
    return [...found];
  }, scope);
}

void test('the page loads each file, and only from its own host', async () => {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(url)) problems.push(`other host: ${request.url()}`);
  });
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${String(response.status())}: ${response.url()}`);
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(url, { waitUntil: 'load' });
  await rest(page, 3);
  assert.deepEqual(problems, []);
  await page.close();
});

void test('no text is cut off at any size, with and without motion', async () => {
  const problems: Record<string, string[]> = {};
  for (const [width, height] of SIZES) {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const page = await open(width, height, { reducedMotion });
      const name = `${String(width)} x ${String(height)}, ${reducedMotion}`;
      assert.equal(await page.locator('[data-panel]').count(), PANELS);
      const found = await cutOff(page, '[data-top], [data-panel], .skills, .install, footer');
      if (found.length > 0) problems[name] = found;
      await page.close();
    }
  }
  assert.deepEqual(problems, {});
});

void test('each moment of the run fills the window in turn', async () => {
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [768, 1024],
    [390, 664],
    [360, 720],
  ] as const) {
    const page = await open(width, height);
    for (const index of [0, 1, 2, 3, 4, 5, 6, 3, 0]) {
      await rest(page, index);
      const shown = await page.evaluate(() => {
        const panels = [...document.querySelectorAll('[data-panel]')];
        // The header is over the first 80 px.
        return [90, innerHeight / 2, innerHeight - 4].map((y) => {
          const panel = document.elementFromPoint(innerWidth / 2, y)?.closest('[data-panel]');
          return panel === null || panel === undefined ? -1 : panels.indexOf(panel);
        });
      });
      assert.deepEqual(shown, [index, index, index], `at ${String(width)} px`);
    }
    await page.close();
  }
});

/** The panel that shows at each height of the window, as a part of it. */
function shownAt(page: Page, heights: readonly number[]): Promise<number[]> {
  return page.evaluate((parts) => {
    const panels = [...document.querySelectorAll('[data-panel]')];
    return parts.map((part) => {
      const at = document.elementFromPoint(4, innerHeight * part);
      return panels.findIndex((panel) => panel.contains(at));
    });
  }, heights);
}

void test('a panel is wiped over the last one, then holds still', async () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 664],
  ] as const) {
    const page = await open(width, height);
    for (let index = 0; index < PANELS - 1; index += 1) {
      const name = `panel ${String(index)} at ${String(width)} px`;
      await rest(page, index + 0.5);
      assert.deepEqual(
        await shownAt(page, [0.2, 0.45, 0.55, 0.99]),
        [index, index, index + 1, index + 1],
        name,
      );
      await rest(page, index + 0.35);
      assert.deepEqual(await shownAt(page, [0.6, 0.99]), [index, index + 1], name);
      for (const hold of [index + 0.1, index + 0.9]) {
        const panel = Math.round(hold);
        await rest(page, hold);
        assert.deepEqual(await shownAt(page, [0.15, 0.99]), [panel, panel], name);
      }
    }
    await page.close();
  }
});

void test('the session stays in one place while the panels change', async () => {
  for (const [width, height] of [
    [1440, 900],
    [860, 700],
    [768, 1024],
    [390, 664],
    [390, 844],
    [360, 720],
  ] as const) {
    const page = await open(width, height);
    assert.equal(await page.locator('[data-run][data-pinned]').count(), 1);
    // The first panel has the install command, so on a phone its session starts lower.
    const first = width < 860 ? 1 : 0;
    const places = await page.evaluate(() =>
      [...document.querySelectorAll('[data-session]')].map((session) => {
        const { x, y, width, height } = session.getBoundingClientRect();
        return [x, y, width, height].map(Math.round).join(' ');
      }),
    );
    assert.equal(places.length, PANELS);
    assert.equal(new Set(places.slice(first)).size, 1, `${String(width)} px: ${places.join(', ')}`);
    await page.close();
  }
});

void test('the whole run is on the page without motion or scripts', async () => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }] as const) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...options });
    await page.goto(url);
    const boxes = await Promise.all(
      (await page.locator('[data-panel]').all()).map((panel) => panel.boundingBox()),
    );
    let end = 0;
    for (const box of boxes) {
      assert.ok(box !== null && box.height > 300);
      assert.ok(
        Math.abs(box.y - end) < 1,
        `a panel starts at ${String(box.y)}, not ${String(end)}`,
      );
      end = box.y + box.height;
    }
    await page.close();
  }
});

void test('Copy puts the install command on the clipboard', async () => {
  const page = await open(1280, 800, { permissions: ['clipboard-read', 'clipboard-write'] });
  for (const button of await page.getByRole('button', { name: 'Copy' }).all()) {
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await button.click();
    await page.getByText('Copied').waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(text, 'npx skills add daniel-kindl/dkstack');
    await page.getByText('Copied').waitFor({ state: 'detached' });
  }
  await page.close();
});

void test('Copy selects the command when the clipboard is blocked', async () => {
  const page = await open(1280, 800);
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
  });
  await page.getByRole('button', { name: 'Copy' }).first().click();
  await page.getByText('Selected').waitFor();
  assert.equal(
    await page.evaluate(() => getSelection()?.toString()),
    'npx skills add daniel-kindl/dkstack',
  );
  await page.close();
});

void test('the keyboard reaches each control, and its focus ring is visible', async () => {
  const page = await open(1440, 900);
  const controls = await page.locator('a, button').all();
  assert.ok(controls.length > 25);
  for (const direction of ['Tab', 'Shift+Tab']) {
    const order = direction === 'Tab' ? controls : controls.slice(0, -1).reverse();
    for (const control of order) {
      await page.keyboard.press(direction);
      await frame(page);
      const problem = await control.evaluate((element) => {
        const luminance = (color: string): number => {
          const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map((part) => {
            const value = Number(part) / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        if (element !== document.activeElement) return 'no focus';
        const box = element.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        if (top === null || !(element.contains(top) || top.contains(element))) return 'covered';
        const style = getComputedStyle(element);
        if (style.outlineStyle === 'none') return 'no ring';
        let behind = element.parentElement;
        while (behind !== null && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') {
          behind = behind.parentElement;
        }
        if (behind === null) return 'no background';
        const ring = luminance(style.outlineColor);
        const ground = luminance(getComputedStyle(behind).backgroundColor);
        const ratio = (Math.max(ring, ground) + 0.05) / (Math.min(ring, ground) + 0.05);
        return ratio >= 3 ? '' : `contrast ${ratio.toFixed(2)}`;
      });
      assert.equal(problem, '', `${direction}: ${String(await control.textContent())}`);
    }
  }
  await page.close();
});

void test('no text is cut off on a skill page', async () => {
  const skills = readdirSync(SKILLS);
  const problems: Record<string, string[]> = {};
  const check = async (width: number): Promise<void> => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const skill of skills) {
      await page.goto(`${url}skills/${skill}/`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').textContent(), skill);
      const found = await cutOff(page, 'body');
      if (found.length > 0) problems[`${skill} at ${String(width)} px`] = found;
    }
    await page.close();
  };
  await Promise.all([320, 390, 768, 859, 860, 1440, 2560].map(check));
  assert.deepEqual(problems, {});
});

/** The words of the tables that go on in a second line. A word can break after a hyphen. */
function splitWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const split: string[] = [];
    for (const cell of document.querySelectorAll('th, td')) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const word of (node.textContent ?? '').matchAll(/[^\s-]+-?/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
          if (lines.size > 1) split.push(word[0]);
        }
      }
    }
    return split;
  });
}

void test('a table does not split a word', async () => {
  const skills = readdirSync(SKILLS);
  const problems: Record<string, string[]> = {};
  const check = async (width: number): Promise<number> => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    let tables = 0;
    for (const skill of skills) {
      await page.goto(`${url}skills/${skill}/`);
      await page.evaluate(() => document.fonts.ready);
      tables += await page.locator('table').count();
      const found = await splitWords(page);
      if (found.length > 0) problems[`${skill} at ${String(width)} px`] = found;
    }
    await page.close();
    return tables;
  };
  const tables = await Promise.all([320, 390, 768, 860, 1440, 1920, 2560].map(check));
  assert.ok(Math.min(...tables) > 0, 'No skill page has a table.');
  assert.deepEqual(problems, {});
});

void test('the keyboard reaches each control of a skill page', async () => {
  const page = await open(1280, 800);
  await page.goto(`${url}skills/set-up-dkstack/`);
  const controls = await page.locator('a, button').all();
  assert.ok(controls.length >= 8);
  for (const control of controls) {
    await page.keyboard.press('Tab');
    const seen = await control.evaluate(
      (element) =>
        element === document.activeElement && getComputedStyle(element).outlineStyle !== 'none',
    );
    assert.ok(seen, String(await control.textContent()));
  }
  await page.close();
});

/** The skills whose page has pictures. */
const PICTURED = [
  'clarify-idea',
  'write-spec',
  'plan-slices',
  'choose-architecture',
  'audit-codebase',
  'build-change',
  'debug-failure',
  'simplify-code',
  'optimize-performance',
  'fix-risks',
  'set-up-checks',
  'design-ui',
  'review-ui',
  'review-change',
  'update-docs',
  'write-clearly',
  'write-pr',
  'pick-skill',
  'deliver-change',
  'delegate-work',
  'set-up-dkstack',
];

/** The parts of the pictures that do not show, and the text that is wider than its box. */
function pictureProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const element of document.querySelectorAll('.skill-pictures *')) {
      const name = `${element.tagName} ${element.textContent.trim().slice(0, 30)}`;
      const style = getComputedStyle(element);
      if (style.opacity === '0') found.push(`hidden: ${name}`);
      if (/[1-9]/.test(style.clipPath)) found.push(`clipped: ${name}`);
      if (element instanceof HTMLElement && style.display !== 'inline') {
        if (element.scrollWidth > element.clientWidth + 1) found.push(`too wide: ${name}`);
      }
    }
    return found;
  });
}

for (const skill of PICTURED) {
  void test(`the pictures of ${skill} are complete without motion or scripts, at any size`, async () => {
    const problems: Record<string, string[]> = {};
    const check = async (width: number): Promise<void> => {
      for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }] as const) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, ...options });
        await page.goto(`${url}skills/${skill}/`);
        assert.ok((await page.locator('[data-scene]').count()) >= 4);
        await page.evaluate(() => document.fonts.ready);
        const found = await pictureProblems(page);
        if (found.length > 0) problems[`${String(width)} px, ${JSON.stringify(options)}`] = found;
        await page.close();
      }
    };
    await Promise.all([320, 390, 560, 768, 860, 1440, 2560].map(check));
    assert.deepEqual(problems, {});
  });
}

for (const skill of PICTURED) {
  void test(`each picture of ${skill} plays when it is in view, and is still within five seconds`, async () => {
    const check = async (width: number): Promise<void> => {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(`${url}skills/${skill}/`);
      const scenes = await page.locator('[data-scene]').all();
      assert.equal(await scenes.at(-1)?.getAttribute('data-scene'), 'wait');
      for (const scene of scenes) {
        await scene.evaluate((element) => {
          element.scrollIntoView({ block: 'center' });
        });
        await page.waitForFunction(
          (element) => element.getAttribute('data-scene') === 'play',
          await scene.elementHandle(),
        );
      }
      const longest = await page.evaluate(() =>
        Math.max(
          ...document
            .getAnimations()
            .map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
        ),
      );
      assert.ok(longest > 0 && longest <= 5000, `${String(longest)} ms`);
      await page.evaluate(async () => {
        await Promise.all(document.getAnimations().map((animation) => animation.finished));
      });
      assert.deepEqual(await pictureProblems(page), [], `at ${String(width)} px`);
      await page.close();
    };
    await Promise.all([390, 1440].map(check));
  });
}

void test('Copy is not shown when scripts are off', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(url);
  assert.equal(await page.getByRole('button', { name: 'Copy' }).count(), 0);
  await page.close();
});

void test('the mark of the logo is lime on graphite only', async () => {
  const page = await open(1280, 800);
  for (const path of ['', ...readdirSync(SKILLS).map((skill) => `skills/${skill}/`)]) {
    await page.goto(`${url}${path}`);
    const problem = await page.evaluate(() => {
      const mark = document.querySelector('.top .logo-mark');
      const ground = document.querySelector('.skill-hero, .start');
      if (mark === null || ground === null) return 'no logo';
      const lime = getComputedStyle(mark).fill === 'rgb(199, 243, 107)';
      const graphite = getComputedStyle(ground).backgroundColor === 'rgb(17, 24, 20)';
      return lime === graphite ? '' : `lime: ${String(lime)}, graphite: ${String(graphite)}`;
    });
    assert.equal(problem, '', path);
  }
  await page.close();
});
