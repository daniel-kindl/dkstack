/** The page of the group Get better yourself. */
import type { Block } from '../blocks.ts';
import { key, plate } from '../scenes.ts';
import { asks, one, page, pile, row, terminal } from './kit.ts';
import { stack, type Part } from './part.ts';

const teachMe: readonly Part[] = [
  {
    title: 'Teach me',
    says: 'You need less help each time.',
    scene: {
      blocks: [2, 1, 0].flatMap((help, index): Block[] => [
        ...Array.from({ length: help }, (_, z): Block => ({
          at: [index * 2.4, 0, z * 0.95],
          size: [1.7, 1.5, 0.9],
          look: 'dark',
          words: 'Help',
          from: [0, 0, 0.8],
          step: index * 6 + z * 2,
        })),
        {
          ...key([index * 2.4, 0, help * 0.95], [0, 0, 1], [1.7, 1.5, 1.2]),
          words: 'You',
          step: index * 6 + 5,
        },
      ]),
      floors: [[-0.4, -0.4, 7.3, 2.6]],
    },
    label: 'Three steps. You stand on two blocks of help, then on one, then on none.',
  },
  {
    title: 'Rules',
    cards: [
      { scene: one('plain', 'flag'), title: 'It says the goal, then starts.' },
      {
        scene: asks('what breaks?'),
        title: 'You think first.',
        label: 'The agent asks: what breaks?',
      },
      {
        scene: row([
          { sign: 'question', look: 'key' },
          { sign: 'lock', look: 'dark' },
          { sign: 'lock', look: 'dark' },
        ]),
        title: 'You get one question at a time.',
      },
      {
        scene: one('plain', 'check', { agent: 'prove it' }),
        title: 'A right answer needs a reason.',
        label: 'The agent says: prove it.',
      },
      {
        scene: one('key', undefined, { you: 'I don’t know', badge: 'pass' }),
        title: '“I don’t know” is fine.',
        label: 'You say that you don’t know, and it gets a check mark.',
      },
      {
        scene: one('key', 'eye', { you: 'just tell me' }),
        title: 'Ask for the answer and you get it.',
        label: 'You say: just tell me.',
      },
      {
        scene: plate(
          [1.9, 1.4, 0.95, 0.5].map((size, index): Block => ({
            at: [index * 1.3, 0, 0],
            size: [1.1, 1, size],
            look: index === 3 ? 'key' : 'dark',
            from: [0, 0, 0.8],
            step: index * 4,
          })),
        ),
        title: 'The hints get fewer.',
      },
    ],
  },
  {
    title: 'Check yourself',
    says: 'It has to back up its own claims too.',
    cards: [
      {
        scene: terminal(['$ node a.js', 'undefined'], 'pass'),
        title: 'Say “prove it” and it has to.',
        label: 'It runs node a.js and shows the result: undefined.',
      },
      {
        scene: one('key', 'check', { agent: 'you’re right' }),
        title: 'If it was wrong, it says so.',
        label: 'The agent says: you’re right.',
      },
    ],
  },
  {
    title: 'The loop',
    says: 'Only a new problem you solve alone counts.',
    scene: row(['Problem', 'Try', 'Hint', 'Check', { words: 'New', look: 'key' }], {
      isLarge: true,
      badge: 'pass',
    }),
    label:
      'Five steps: a problem, your try, a small hint, a check, and a new problem you solve alone.',
  },
  {
    title: 'Find the gap',
    cards: [
      {
        scene: row([{ look: 'plain' }, { look: 'open' }, { look: 'plain' }]),
        title: 'You don’t know it yet.',
        text: 'It explains it, briefly.',
      },
      {
        scene: one('plain', undefined, { badge: 'fail' }),
        title: 'You have the wrong picture.',
        label: 'The block is crossed out.',
        text: 'You get a case that breaks it.',
      },
      {
        scene: row(['1', { words: '2', look: 'key' }, '3'], {
          things: [{ at: [1.9, 0.9, 1.1], kind: 'cursor', step: 14 }],
        }),
        title: 'You missed a step.',
        label: 'The pointer is on step 2 of 3.',
        text: 'It points at the step, not the fix.',
      },
      {
        scene: one('dark', undefined, { you: 'probably' }),
        title: 'You’re guessing.',
        label: 'You say: probably.',
        text: 'It asks what would prove you wrong.',
      },
      {
        scene: pile([
          { words: 'Answer', badge: 'pass' },
          { words: 'Reason', look: 'key', badge: 'fail' },
        ]),
        title: 'Right answer, wrong reason.',
        label: 'The answer has a check mark, and the reason has a cross.',
        text: 'You get a case where the reason fails.',
      },
      {
        scene: one('key', 'check', { you: 'is it?' }),
        title: 'You’re right but not sure.',
        label: 'The answer is right, and you ask: is it?',
        text: 'It shows you why it holds.',
      },
    ],
  },
  {
    title: 'Exercises',
    cards: [
      {
        scene: page(['AI wrote it', '+ cache'], { agent: 'why?' }),
        title: 'Defend it',
        label: 'The AI added a cache. You get asked: why?',
        text: 'Explain each choice, or throw it out.',
      },
      {
        scene: one('open', 'pen'),
        title: 'Design first',
        text: 'You design it before you see the code.',
      },
      {
        scene: one('plain', 'lens', { you: 'show logs' }),
        title: 'Investigate',
        label: 'You say: show logs.',
        text: 'You only get the evidence you ask for.',
      },
      {
        scene: one('plain', 'bug', { agent: 'I checked!' }),
        title: 'Find what’s wrong',
        label: 'The AI says: I checked!',
        text: 'Something in the AI’s answer may be off.',
      },
      {
        scene: one('dark', 'undo'),
        title: 'Look back',
        text: 'Why did the mistake look right back then?',
      },
    ],
  },
  {
    title: 'Notes',
    says: 'It shows you a note before it saves it.',
    scene: page(['learning.md', 'Revisit:', '- cache keys'], { isLarge: true, you: 'yes' }),
    label: 'A note in learning.md that says: revisit cache keys. You say yes.',
  },
  {
    title: 'End',
    says: 'No grade and no empty praise.',
    scene: stack([
      { name: 'Alone', note: 'You found the stale cache', look: 'key' },
      { name: 'With help', note: 'You needed one hint for the fix' },
      { name: 'Next time', note: 'The same bug, in code you don’t know', look: 'open' },
    ]),
  },
];

export const teach: Readonly<Record<string, readonly Part[]>> = { 'teach-me': teachMe };
