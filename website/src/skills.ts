/**
 * The skills of the repository in the groups of the page. A test compares them with `skills/`.
 * `title` says what the reader gets. `ask` is a request that starts the skill.
 */
export interface Skill {
  name: string;
  title: string;
  ask: string;
}

export interface SkillGroup {
  name: string;
  color: 'violet' | 'red' | 'chalk' | 'sky' | 'lime' | 'graphite';
  skills: readonly Skill[];
}

export const skillGroups: readonly SkillGroup[] = [
  {
    name: 'Decide',
    color: 'violet',
    skills: [
      {
        name: 'clarify-idea',
        title: 'It asks only what you must decide.',
        ask: 'grill me about this idea',
      },
      {
        name: 'write-spec',
        title: 'It writes down what done means.',
        ask: 'write a spec for the CSV export',
      },
      {
        name: 'plan-slices',
        title: 'It cuts big work into steps that work.',
        ask: 'break this feature down',
      },
      {
        name: 'choose-architecture',
        title: 'It compares the options and picks one.',
        ask: 'which approach should we use for sync?',
      },
      {
        name: 'audit-codebase',
        title: 'It shows you where the project is weak.',
        ask: 'audit this codebase',
      },
    ],
  },
  {
    name: 'Build and fix',
    color: 'red',
    skills: [
      {
        name: 'build-change',
        title: 'It proves that the change works.',
        ask: 'implement the CSV export, do not commit',
      },
      {
        name: 'debug-failure',
        title: 'It finds out why it broke.',
        ask: 'why does the March report show the wrong total?',
      },
      {
        name: 'simplify-code',
        title: 'Simpler code that does the same.',
        ask: 'clean up this code',
      },
      {
        name: 'optimize-performance',
        title: 'It keeps only what makes it faster.',
        ask: 'make this page load faster',
      },
      {
        name: 'fix-risks',
        title: 'It closes the holes that matter.',
        ask: 'make the login robust',
      },
      {
        name: 'set-up-checks',
        title: 'It lets your agent test its own work.',
        ask: 'make the tests faster for agents',
      },
    ],
  },
  {
    name: 'Design',
    color: 'chalk',
    skills: [
      {
        name: 'design-ui',
        title: 'It designs with you, not for you.',
        ask: 'make the settings page look better',
      },
      {
        name: 'review-ui',
        title: 'It finds what gets in your users’ way.',
        ask: 'does this page look right?',
      },
    ],
  },
  {
    name: 'Check and explain',
    color: 'sky',
    skills: [
      {
        name: 'review-change',
        title: 'One clear answer: approve or change it.',
        ask: 'review this branch',
      },
      { name: 'update-docs', title: 'Docs that match the code.', ask: 'update the README' },
      {
        name: 'write-clearly',
        title: 'Text that gets to the point.',
        ask: 'shorten this status update',
      },
      {
        name: 'write-pr',
        title: 'A pull request that tells the truth.',
        ask: 'write the PR',
      },
    ],
  },
  {
    name: 'Hand over the whole job',
    color: 'lime',
    skills: [
      {
        name: 'pick-skill',
        title: 'It picks the right skill for you.',
        ask: 'dk make this faster',
      },
      {
        name: 'deliver-change',
        title: 'It takes a change all the way to ready.',
        ask: 'dk fix the negative price bug',
      },
      {
        name: 'delegate-work',
        title: 'It checks the work of its helpers.',
        ask: 'get a second opinion on this',
      },
      {
        name: 'set-up-dkstack',
        title: 'It sets up dkstack in your project.',
        ask: 'set up dkstack',
      },
    ],
  },
  {
    name: 'Get better yourself',
    color: 'graphite',
    skills: [
      {
        name: 'dk-learn',
        title: 'It makes you think first.',
        ask: '/dk-learn make me defend this PR',
      },
    ],
  },
];
