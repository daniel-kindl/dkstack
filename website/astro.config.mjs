import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://daniel-kindl.github.io',
  base: '/dkstack',
  trailingSlash: 'always',
  // Commands and output have one color.
  markdown: { syntaxHighlight: false },
});
