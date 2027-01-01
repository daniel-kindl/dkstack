import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://daniel-kindl.github.io',
  base: '/dkstack',
  trailingSlash: 'always',
  // The old addresses of the renamed skills.
  redirects: {
    '/skills/dk-grill': '/dkstack/skills/clarify-idea/',
    '/skills/dk-spec': '/dkstack/skills/write-spec/',
    '/skills/dk-plan': '/dkstack/skills/plan-slices/',
    '/skills/dk-architect': '/dkstack/skills/choose-architecture/',
    '/skills/dk-audit': '/dkstack/skills/audit-codebase/',
  },
  // Commands and output have one color.
  markdown: { syntaxHighlight: false },
});
