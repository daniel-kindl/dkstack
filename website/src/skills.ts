/** The skills of the repository in the groups of the page. A test compares them with `skills/`. */
export const skillGroups: readonly { name: string; skills: readonly string[] }[] = [
  { name: 'Decide', skills: ['dk-grill', 'dk-spec', 'dk-plan', 'dk-architect', 'dk-audit'] },
  {
    name: 'Build and fix',
    skills: ['dk-build', 'dk-debug', 'dk-simplify', 'dk-optimize', 'dk-harden', 'dk-factory'],
  },
  { name: 'Design', skills: ['dk-design', 'dk-critique'] },
  { name: 'Check and explain', skills: ['dk-review', 'dk-docs', 'dk-write', 'dk-pr'] },
  { name: 'Hand over the whole job', skills: ['dk', 'dk-deliver', 'dk-delegate', 'dk-init'] },
  { name: 'Get better yourself', skills: ['dk-learn'] },
];
