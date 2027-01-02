import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawScene, group, inOrder, SMALL, type Block, type Scene } from '../src/blocks.ts';
import { parts } from '../src/parts/index.ts';
import { cube, plates, run } from '../src/scenes.ts';

void test('a block is drawn after each block that it covers', () => {
  const back: Block = { at: [0, 0, 0] };
  const right: Block = { at: [1, 0, 0] };
  const left: Block = { at: [0, 1, 0] };
  const top: Block = { at: [0, 0, 1] };
  const front: Block = { at: [1, 1, 1] };
  const order = inOrder([front, top, left, right, back]);
  assert.equal(order[0], back);
  assert.equal(order.at(-1), front);
});

void test('a long block stays behind a small one in front of it', () => {
  const long: Block = { at: [0, 0, 0], size: [5, 1, 1] };
  const small: Block = { at: [0, 1, 0] };
  assert.deepEqual(inOrder([small, long]), [long, small]);
});

void test('a drawing that is larger than its frame is an error', () => {
  assert.throws(() => drawScene({ blocks: [{ at: [0, 0, 0] }], frame: [40, 40] }), /larger/);
});

void test('a block moves from its start to its place on the screen', () => {
  const { blocks } = drawScene({ unit: 50, blocks: [{ at: [0, 0, 0], from: [0, 0, 2], step: 3 }] });
  assert.equal(blocks[0]?.motion, '--dx: 0px; --dy: -100px; --i: 3');
});

void test('words and a sign lie on a face of their block', () => {
  const { blocks } = drawScene({
    blocks: [
      { at: [0, 0, 0], words: ['one', 'two'] },
      { at: [1, 0, 0], sign: 'check' },
    ],
  });
  assert.deepEqual(blocks[0]?.marks.map(({ text }) => text).sort(), ['one', 'two']);
  assert.equal(blocks[1]?.marks.length, 1);
  assert.ok(blocks[1].marks[0]?.d);
});

void test('the words, the signs and the blocks have the same sizes on all pages', () => {
  const sizes = new Set<string>();
  for (const its of Object.values(parts)) {
    for (const { scene, cards = [] } of its) {
      for (const one of [...(scene === undefined ? [] : [scene]), ...cards.map((c) => c.scene)]) {
        assert.ok(one.isIcon !== true && [undefined, SMALL].includes(one.unit));
        for (const { size, isCode } of drawScene(one).blocks.flatMap(({ marks }) => marks)) {
          if (size !== undefined)
            sizes.add(`${isCode === true ? 'code' : 'words'} ${String(size)}`);
        }
      }
    }
  }
  assert.deepEqual([...sizes].sort(), ['code 14', 'words 15']);
});

void test('words or a sign that are larger than their face are an error', () => {
  const size = [1, 1, 0.3] as const;
  assert.throws(() => drawScene({ blocks: [{ at: [0, 0, 0], words: 'Checkout' }] }), /larger/);
  assert.throws(() => drawScene({ blocks: [{ at: [0, 0, 0], size, sign: 'check' }] }), /larger/);
});

void test('a message and a floor make the drawing larger', () => {
  const widthOf = (more: Partial<Scene>): number =>
    Number(drawScene({ blocks: [{ at: [0, 0, 0] }], ...more }).viewBox.split(' ')[2]);
  const alone = widthOf({});
  const message = { at: [0.5, 0.5, 1], kind: 'agent', words: 'a longer message' } as const;
  assert.ok(widthOf({ things: [message] }) > alone);
  assert.ok(widthOf({ floors: [[-1, -1, 3, 3]] }) > alone);
});

void test('a picture of a skill has no words, because an icon has no font', () => {
  for (const [skill, { blocks, things = [] }] of Object.entries(plates)) {
    assert.ok(![...blocks, ...things].some(({ words }) => words !== undefined), skill);
  }
});

void test('a group leaves out the blocks that its function drops', () => {
  assert.equal(group([2, 2, 2], (x) => (x === 0 ? {} : undefined)).length, 4);
});

void test('the two pictures of the tests show the numbers of the run', () => {
  const down = (blocks: readonly Block[]): number =>
    blocks.filter(({ size }) => (size?.[2] ?? 1) < 0.5).length;
  assert.equal(run.red.blocks.length, 24);
  assert.equal(down(run.red.blocks), 2);
  assert.equal(run.green.blocks.length, 24);
  assert.equal(down(run.green.blocks), 0);
});

void test('each scene can be drawn, and no two of its blocks are in one place', () => {
  const scenes: [string, Scene][] = Object.entries({ cube, ...run, ...plates });
  for (const [skill, its] of Object.entries(parts)) {
    for (const { title, scene, cards = [] } of its) {
      if (scene !== undefined) scenes.push([`${skill}, ${title}`, scene]);
      scenes.push(...cards.map((card): [string, Scene] => [`${skill}, ${card.title}`, card.scene]));
    }
  }
  for (const [name, scene] of scenes) {
    assert.ok(drawScene(scene).blocks.length > 0, name);
    for (const [index, one] of scene.blocks.entries()) {
      for (const other of scene.blocks.slice(index + 1)) {
        const isApart = [0, 1, 2].some((axis) => {
          const [a = 0, b = 0] = [one.at[axis], other.at[axis]];
          const [sizeA = 1, sizeB = 1] = [one.size?.[axis], other.size?.[axis]];
          return a + sizeA <= b + 1e-6 || b + sizeB <= a + 1e-6;
        });
        assert.ok(isApart, `${name}: ${one.at.join(' ')} and ${other.at.join(' ')}`);
      }
    }
  }
});

void test('each picture that adds something to its words has a description', () => {
  const missing: string[] = [];
  for (const [skill, its] of Object.entries(parts)) {
    for (const { title, scene, label, cards = [] } of its) {
      if (scene !== undefined && (label ?? scene.label) === undefined) missing.push(title);
      for (const card of cards) {
        const { blocks, things = [], label: own } = card.scene;
        const says = ['you', 'agent', 'pass', 'fail', 'question'];
        const isExample =
          blocks.some(({ words = [] }) => [words].flat().join('').trim() !== '') ||
          things.some(({ kind }) => says.includes(kind));
        if (isExample && (card.label ?? own) === undefined) missing.push(`${skill}: ${card.title}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

void test('the words of a stack are in its description, and a phone has its own stack', () => {
  const stacks = Object.values(parts)
    .flatMap((its) => its.flatMap(({ scene, cards = [] }) => [scene, ...cards.map((c) => c.scene)]))
    .filter((scene) => scene?.narrow !== undefined);
  assert.ok(stacks.length > 20);
  for (const scene of stacks) {
    for (const { text, note } of scene?.labels ?? []) {
      assert.ok(scene?.label?.includes(`${text}: ${[note].flat().join(' ')}.`), text);
    }
    assert.ok(scene?.narrow !== undefined && drawScene(scene.narrow).width <= 350);
    // A third line of a note runs into the name of the next plate.
    for (const { text, note } of scene.narrow.labels ?? []) {
      assert.ok([note].flat().length <= 2, `${text}: ${[note].flat().join(' ')}`);
    }
  }
});
