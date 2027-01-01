import type { Mood } from './cube.ts';

/**
 * The skills of the repository in the groups of the page. A test compares them with `skills/`.
 * `title` says what the reader gets. `ask` is a request that starts the skill.
 */
export interface Skill {
  name: string;
  title: string;
  /** How the Cube looks on its page. */
  mood: Mood;
  ask: string;
}

export interface SkillGroup {
  name: string;
  skills: readonly Skill[];
}

/** The id of a group on the home page. */
export const groupId = (name: string): string => name.toLowerCase().replaceAll(' ', '-');

export const skillGroups: readonly SkillGroup[] = [
  {
    name: 'Decide',
    skills: [
      {
        name: 'clarify-idea',
        title: 'Works out what you actually want before anyone codes.',
        mood: 'asking',
        ask: 'grill me about this idea',
      },
      {
        name: 'write-spec',
        title: 'Gets it in writing before the code starts.',
        mood: 'working',
        ask: 'write a spec for the CSV export',
      },
      {
        name: 'plan-slices',
        title: 'Breaks a big feature into pieces that each work.',
        mood: 'thinking',
        ask: 'break this feature down',
      },
      {
        name: 'choose-architecture',
        title: 'Compares the options and tells you which one to pick.',
        mood: 'thinking',
        ask: 'which approach should we use for sync?',
      },
      {
        name: 'audit-codebase',
        title: 'Tells you what’s wrong with your codebase, worst first.',
        mood: 'thinking',
        ask: 'audit this codebase',
      },
    ],
  },
  {
    name: 'Build and fix',
    skills: [
      {
        name: 'build-change',
        title: 'Builds it, then shows you that it works.',
        mood: 'working',
        ask: 'implement the CSV export, do not commit',
      },
      {
        name: 'debug-failure',
        title: 'Finds out why it broke.',
        mood: 'thinking',
        ask: 'why does the March report show the wrong total?',
      },
      {
        name: 'simplify-code',
        title: 'Cleans up code without changing what it does.',
        mood: 'working',
        ask: 'clean up this code',
      },
      {
        name: 'optimize-performance',
        title: 'Makes it faster, with numbers to show it.',
        mood: 'working',
        ask: 'make this page load faster',
      },
      {
        name: 'fix-risks',
        title: 'Fixes the security and reliability problems that matter most.',
        mood: 'working',
        ask: 'make the login robust',
      },
      {
        name: 'set-up-checks',
        title: 'Gives your agent a way to test its own work.',
        mood: 'working',
        ask: 'make the tests faster for agents',
      },
    ],
  },
  {
    name: 'Design',
    skills: [
      {
        name: 'design-ui',
        title: 'Draws a few versions and lets you choose.',
        mood: 'asking',
        ask: 'make the settings page look better',
      },
      {
        name: 'review-ui',
        title: 'Uses your app and shows you where people get stuck.',
        mood: 'thinking',
        ask: 'does this page look right?',
      },
    ],
  },
  {
    name: 'Check and explain',
    skills: [
      {
        name: 'review-change',
        title: 'Reviews the diff and gives you a straight answer.',
        mood: 'thinking',
        ask: 'review this branch',
      },
      {
        name: 'update-docs',
        title: 'Finds the docs your change made wrong and fixes them.',
        mood: 'working',
        ask: 'update the README',
      },
      {
        name: 'write-clearly',
        title: 'Makes what you wrote shorter and easier to read.',
        mood: 'working',
        ask: 'shorten this status update',
      },
      {
        name: 'write-pr',
        title: 'Writes the pull request from the actual diff.',
        mood: 'working',
        ask: 'write the PR',
      },
    ],
  },
  {
    name: 'Hand over the whole job',
    skills: [
      {
        name: 'pick-skill',
        title: 'Say what you want and it picks the skill.',
        mood: 'thinking',
        ask: 'dk make this faster',
      },
      {
        name: 'deliver-change',
        title: 'Takes a change from your request to ready to merge.',
        mood: 'done',
        ask: 'dk fix the negative price bug',
      },
      {
        name: 'delegate-work',
        title: 'Hands work to other agents and checks what comes back.',
        mood: 'asking',
        ask: 'get a second opinion on this',
      },
      {
        name: 'set-up-dkstack',
        title: 'Gets every agent in your project on the same rules.',
        mood: 'working',
        ask: 'set up dkstack',
      },
    ],
  },
  {
    name: 'Get better yourself',
    skills: [
      {
        name: 'teach-me',
        title: 'Asks you to work it out before it helps.',
        mood: 'asking',
        ask: '/teach-me make me defend this PR',
      },
    ],
  },
];

export const skillCount = skillGroups.reduce((sum, group) => sum + group.skills.length, 0);
