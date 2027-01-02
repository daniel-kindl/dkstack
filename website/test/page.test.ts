import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { after, before, suite, test } from 'node:test';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { serve } from './site.ts';

const SKILLS = join(import.meta.dirname, '..', '..', 'skills');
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

/** The text that the window cuts off. */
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
        for (const box of range.getClientRects()) {
          if (box.left < 0 || box.right > width + 0.5) found.add(`cut off: ${text.slice(0, 40)}`);
        }
      }
    }
    return [...found];
  }, scope);
}

/** The home page and the page of each skill. */
const PICTURED = ['', ...readdirSync(SKILLS)];

/** The parts of the pictures that do not show, and the text that is wider than its box. */
function pictureProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const element of document.querySelectorAll(
      '.skill-pictures *, .blocks, .blocks *, .cube, .cube *',
    )) {
      // A wide window does not show the pictures for a phone, and a phone not the wide ones.
      if (!element.checkVisibility()) continue;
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

// The tests mostly wait for pages and motion, so they run side by side. Each one has its own pages.
void suite('the pages in a browser', { concurrency: 6 }, () => {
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
    await page.locator('footer').scrollIntoViewIfNeeded();
    assert.deepEqual(problems, []);
    await page.close();
  });

  void test('no text is cut off at any size, with and without motion', async () => {
    const problems: Record<string, string[]> = {};
    const check = async (reducedMotion: 'no-preference' | 'reduce'): Promise<void> => {
      const page = await open(320, 568, { reducedMotion });
      // A new size for the same page is a lot faster than a new page for each size.
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        const found = await cutOff(page, 'body');
        const name = `${String(width)} x ${String(height)}, ${reducedMotion}`;
        if (found.length > 0) problems[name] = found;
      }
      await page.close();
    };
    await Promise.all([check('no-preference'), check('reduce')]);
    assert.deepEqual(problems, {});
  });

  void test('the logo and the links of the header do not touch', async () => {
    const page = await open(320, 800);
    for (const path of ['', 'skills/review-change/']) {
      await page.goto(`${url}${path}`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 360, 390, 560, 900]) {
        await page.setViewportSize({ width, height: 800 });
        const logo = await page.locator('.top .logo').boundingBox();
        const link = await page.locator('.top nav a:visible').first().boundingBox();
        assert.ok(logo !== null && link !== null);
        const space = link.x - logo.x - logo.width;
        assert.ok(space >= 12, `${String(space)} px at ${String(width)} px on /${path}`);
      }
    }
    await page.close();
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
          while (
            behind !== null &&
            getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)'
          ) {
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
    const page = await browser.newPage();
    for (const skill of skills) {
      await page.goto(`${url}skills/${skill}/`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').textContent(), skill);
      for (const width of [320, 390, 768, 859, 860, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const found = await cutOff(page, 'body');
        if (found.length > 0) problems[`${skill} at ${String(width)} px`] = found;
      }
    }
    await page.close();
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

  for (const skill of PICTURED) {
    const path = skill === '' ? '' : `skills/${skill}/`;
    const name = skill === '' ? 'the home page' : skill;
    void test(`the pictures of ${name} are complete without motion or scripts, at any size`, async () => {
      const problems: Record<string, string[]> = {};
      for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }] as const) {
        const page = await browser.newPage(options);
        await page.goto(`${url}${path}`);
        assert.ok((await page.locator('.blocks[data-scene]').count()) >= 4);
        await page.evaluate(() => document.fonts.ready);
        for (const width of [320, 390, 560, 768, 860, 1440, 2560]) {
          await page.setViewportSize({ width, height: 900 });
          const found = await pictureProblems(page);
          if (found.length > 0) problems[`${String(width)} px, ${JSON.stringify(options)}`] = found;
        }
        await page.close();
      }
      assert.deepEqual(problems, {});
    });
  }

  for (const skill of PICTURED) {
    const path = skill === '' ? '' : `skills/${skill}/`;
    const name = skill === '' ? 'the home page' : skill;
    void test(`each picture of ${name} plays when it is in view, and is still within five seconds`, async () => {
      const check = async (width: number): Promise<void> => {
        const page = await browser.newPage({ viewport: { width, height: 800 } });
        await page.goto(`${url}${path}`);
        const scenes = await page.locator('[data-scene]:visible').all();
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

  void test('the last pictures of a page also play in a high window', async () => {
    const check = async (skills: readonly string[]): Promise<void> => {
      const page = await browser.newPage({ viewport: { width: 1440, height: 2400 } });
      for (const skill of skills) {
        await page.goto(`${url}${skill === '' ? '' : `skills/${skill}/`}`);
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await page.waitForFunction(() =>
          [...document.querySelectorAll('[data-scene]')].every((scene) => {
            const { top, bottom, height } = scene.getBoundingClientRect();
            const isInView = height > 0 && top >= 0 && bottom <= window.innerHeight;
            return !isInView || scene.getAttribute('data-scene') === 'play';
          }),
        );
      }
      await page.close();
    };
    const half = PICTURED.length / 2;
    await Promise.all([check(PICTURED.slice(0, half)), check(PICTURED.slice(half))]);
  });

  void test('the words in the pictures of a skill have at least 12 px on a phone', async () => {
    const page = await open(390, 844);
    const small: string[] = [];
    for (const skill of readdirSync(SKILLS)) {
      await page.goto(`${url}skills/${skill}/`);
      small.push(
        ...(await page.evaluate(() =>
          [...document.querySelectorAll<SVGSVGElement>('.skill-pictures svg')].flatMap((svg) => {
            const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
            return [...svg.querySelectorAll('text')]
              .filter((text) => svg.checkVisibility() && text.textContent.trim() !== '')
              .map((text) => ({ text, size: parseFloat(getComputedStyle(text).fontSize) * scale }))
              .filter(({ size }) => size < 12)
              .map(({ text, size }) => `${text.textContent.trim()}: ${size.toFixed(1)} px`);
          }),
        )),
      );
    }
    await page.close();
    assert.deepEqual(small, []);
  });

  void test('the words of each picture stay inside the window of a small phone', async () => {
    const outside: string[] = [];
    for (const width of [320, 360, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 800 },
        reducedMotion: 'reduce',
      });
      for (const skill of readdirSync(SKILLS)) {
        await page.goto(`${url}skills/${skill}/`);
        await page.evaluate(() => document.fonts.ready);
        const found = await page.evaluate(() =>
          [...document.querySelectorAll('.skill-pictures text')]
            .filter((text) => text.checkVisibility())
            .filter((text) => {
              const { left, right } = text.getBoundingClientRect();
              return left < 0 || right > window.innerWidth;
            })
            .map((text) => text.textContent.trim()),
        );
        outside.push(...found.map((text) => `${skill} at ${String(width)} px: ${text}`));
      }
      await page.close();
    }
    assert.deepEqual(outside, []);
  });

  void test('the eyes of the Cube follow the pointer, and stay with less motion', async () => {
    const look = async (reducedMotion: 'no-preference' | 'reduce', x: number): Promise<number> => {
      const page = await open(1280, 800, { reducedMotion });
      await page.mouse.move(x, 300);
      const value = await page
        .locator('.hero .cube')
        .evaluate((cube) => parseFloat(getComputedStyle(cube).getPropertyValue('--look')) || 0);
      await page.close();
      return value;
    };
    assert.ok((await look('no-preference', 10)) < -5);
    assert.ok((await look('no-preference', 1270)) > 5);
    assert.equal(await look('reduce', 10), 0);
  });

  void test('Copy is not shown when scripts are off', async () => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(url);
    assert.equal(await page.getByRole('button', { name: 'Copy' }).count(), 0);
    await page.close();
  });

  void test('each page has the Cube as its logo, in the header and in the footer', async () => {
    const page = await open(1280, 800);
    for (const path of ['', ...readdirSync(SKILLS).map((skill) => `skills/${skill}/`)]) {
      await page.goto(`${url}${path}`);
      const keys = page.locator('.logo-mark .key .left');
      assert.equal(await keys.count(), 2, path);
      for (const key of await keys.all()) {
        const fill = await key.evaluate((element) => getComputedStyle(element).fill);
        assert.equal(fill, 'rgb(61, 214, 140)', path);
      }
    }
    await page.close();
  });
});
