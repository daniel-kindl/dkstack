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
    '/skills/dk-build': '/dkstack/skills/build-change/',
    '/skills/dk-debug': '/dkstack/skills/debug-failure/',
    '/skills/dk-simplify': '/dkstack/skills/simplify-code/',
    '/skills/dk-optimize': '/dkstack/skills/optimize-performance/',
    '/skills/dk-harden': '/dkstack/skills/fix-risks/',
    '/skills/dk-factory': '/dkstack/skills/set-up-checks/',
    '/skills/dk-design': '/dkstack/skills/design-ui/',
    '/skills/dk-critique': '/dkstack/skills/review-ui/',
    '/skills/dk-review': '/dkstack/skills/review-change/',
    '/skills/dk-docs': '/dkstack/skills/update-docs/',
    '/skills/dk-write': '/dkstack/skills/write-clearly/',
    '/skills/dk-pr': '/dkstack/skills/write-pr/',
    '/skills/dk': '/dkstack/skills/pick-skill/',
    '/skills/dk-deliver': '/dkstack/skills/deliver-change/',
    '/skills/dk-delegate': '/dkstack/skills/delegate-work/',
    '/skills/dk-init': '/dkstack/skills/set-up-dkstack/',
    '/skills/dk-learn': '/dkstack/skills/teach-me/',
  },
  // Commands and output have one color.
  markdown: { syntaxHighlight: false },
});
