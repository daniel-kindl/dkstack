import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

const skills = defineCollection({
  loader: glob({
    base: '../skills',
    pattern: '*/SKILL.md',
    generateId: ({ entry }) => entry.split('/')[0] ?? entry,
  }),
});

export const collections = { skills };
