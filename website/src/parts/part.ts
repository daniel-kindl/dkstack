/** The parts of a skill page. Each part is one heading of its `SKILL.md`, in the same order. */
import type { Block, Look, Scene } from '../blocks.ts';

/** A small picture with a few words. */
export interface Card {
  scene: Scene;
  title: string;
  /** What the picture adds to the title, for a person who does not see it. */
  label?: string;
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
  note: string;
  look?: Look;
}

/** The edge of a plate, the distance between two plates, and the longest line of a note. */
interface Measures {
  edge: number;
  step: number;
  letters: number;
}

const WIDE: Measures = { edge: 2.3, step: 1.22, letters: Infinity };
const PHONE: Measures = { edge: 1.75, step: 1.8, letters: 21 };

/** The words in lines that are not longer than a number of letters. */
function inLines(words: string, letters: number): string[] {
  const lines: string[] = [];
  for (const word of words.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= letters) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

function plates(layers: readonly Layer[], { edge, step, letters }: Measures): Scene {
  const height = (index: number): number => (layers.length - 1 - index) * step;
  return {
    blocks: layers.map(({ look = 'plain' }, index): Block => ({
      at: [0, 0, height(index)],
      size: [edge, edge, 0.42],
      look,
      from: [0, 0, 0.9],
      step: (layers.length - index) * 4,
    })),
    labels: layers.map(({ name, note }, index) => {
      const lines = inLines(note, letters);
      return {
        // The middle of the text is beside the middle of the plate.
        at: [edge + 0.25, -0.25, height(index) + 0.05 + lines.length * 0.27],
        text: name,
        note: lines,
        isBeside: true,
        step: (layers.length - index) * 4 + 4,
      };
    }),
  };
}

/** A stack of plates with a name beside each one, the first on top. The stack grows from the ground. */
export const stack = (layers: readonly Layer[]): Scene => ({
  ...plates(layers, WIDE),
  narrow: plates(layers, PHONE),
  label: `A stack, from the top. ${layers.map(({ name, note }) => `${name}: ${note}.`).join(' ')}`,
});
