import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://daniel-kindl.github.io',
  base: '/dkstack',
  trailingSlash: 'always',
  // The old address of a renamed skill.
  redirects: { '/skills/dk-grill': '/dkstack/skills/clarify-idea/' },
  // Commands and output have one color.
  markdown: { syntaxHighlight: false },
});
