/** The parts of a skill page. Each part is one heading of its `SKILL.md`, in the same order. */
import type { Block, Look, Scene } from '../blocks.ts';

/** A small picture with a few words. */
export interface Card {
  scene: Scene;
  title: string;
  text?: string;
  /** What the person says before it. */
  ask?: string;
}

export interface Part {
  /** The heading in `SKILL.md`. */
  title: string;
  /** What the picture says, in one line. */
  says?: string;
  /** One wide picture, with its description. */
  scene?: Scene;
  label?: string;
  cards?: readonly Card[];
}

interface Layer {
  name: string;
  note?: string;
  look?: Look;
}

const LAYER = 2.3;
const STEP = 1.32;

/** A stack of plates with a name beside each one, the first on top. The stack grows from the ground. */
export function stack(layers: readonly Layer[]): Scene {
  const height = (index: number): number => (layers.length - 1 - index) * STEP;
  return {
    unit: 46,
    blocks: layers.map(({ look = 'plain' }, index): Block => ({
      at: [0, 0, height(index)],
      size: [LAYER, LAYER, 0.42],
      look,
      from: [0, 0, 0.9],
      step: (layers.length - index) * 4,
    })),
    labels: layers.map(({ name, note }, index) => ({
      at: [LAYER + 0.25, -0.25, height(index) + (note === undefined ? 0.1 : 0.32)],
      text: name,
      ...(note === undefined ? {} : { note }),
      isBeside: true,
      step: (layers.length - index) * 4 + 4,
    })),
  };
}
