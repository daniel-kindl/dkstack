# Using dkstack

[Start with the setup prompt](../README.md#start) to connect your project to dkstack.
This guide covers manual setup, optional skill installation, and updates.

[Manual setup](#manual-setup) · [Install skills](#install-the-skills) · [Follow versions](#follow-versions) · [Choose a workflow](#choose-a-workflow) · [Browse the rules](#what-is-in-each-section)

## Manual setup

1. Copy [sample-AGENTS.md](../sample-AGENTS.md) into a new `AGENTS.md`, or merge it into your existing file.
2. Keep your project facts and record approved rule exceptions in that file.
3. Configure your agent to read `AGENTS.md`, if needed. For Claude Code, add `@AGENTS.md` to `CLAUDE.md`.

For other clients, see step 5 in the [setup instructions](../skills/setup-dkstack/SKILL.md#steps).
Then [check the setup in a new session](../README.md#start).

## Install the skills

Skill installation is optional. The setup skill lets your agent read the shared guidance directly.
Install skills so your agent can find them in its local skill folder.
These copies still link to dkstack's rule pages.

The [skills CLI](https://github.com/vercel-labs/skills#install-a-skill) requires Node.js 22.20 or later.
From your project directory, install `triage`:

```bash
npx skills add https://github.com/daniel-kindl/dkstack/tree/v1 --skill triage
```

Replace `triage` with another name from the [skills list](../skills/index.md).
To see available skills before installing:

```bash
npx skills add https://github.com/daniel-kindl/dkstack/tree/v1 --list
```

For offline skill bundles and the reference check, read the [interoperability guide](agent-skills-compatibility.md).

Installed skills do not update by themselves.
For skills installed from `v1`, run `npx skills update` after a release.

## Release status

Read the [latest release notes](https://github.com/daniel-kindl/dkstack/releases/latest) or the full [changelog](../CHANGELOG.md).
The setup uses `v1`, the branch for compatible releases.
The `main` branch contains work that is not released yet.

## Follow versions

Choose the version in the dkstack entry URL in your project's `AGENTS.md`.

| What you need | What to use |
| --- | --- |
| Compatible updates as they are released. | Keep `v1` in your dkstack URL. |
| A fixed version, or a return to a known good release. | Replace `v1` with a published `vX.Y.Z` tag. |
| The next major version. | Read its changelog and migration steps before changing the URL. |

When you pin a tag, your agent must read all dkstack files from that tag.
Follow the [version rule](../AGENTS.md#version).
If you installed skills, install them again with that same tag in place of `v1` in the install command.
Changing the entry URL does not update local skill copies.

The documentation calls a repository whose `AGENTS.md` points to dkstack a **consumer**.
See [how consumers follow versions](adr/0001-how-consumers-follow-versions.md) for the release model.

## What is in each section

| Find guidance for | Read |
| --- | --- |
| Agent instructions and project rules. | [AGENTS.md](../AGENTS.md) |
| Design decisions and code. | [Architecture](../architecture/index.md) · [Coding](../coding/index.md) |
| Tests and interfaces. | [Test-driven development](../tdd/index.md) · [UI and accessibility](../ui/index.md) |
| Commits, reviews, and releases. | [Version control](../version-control/index.md) · [Workflow](../workflow/index.md) · [Versioning](../versioning/index.md) |
| Clear text and learning. | [Writing](../writing/index.md) · [Learning](../learning/index.md) |
| Project documentation for each audience. | [Documentation](../documentation/index.md) |
| Task instructions and practical advice. | [Skills](../skills/index.md) · [Tips](../tips/index.md) |

## Choose a workflow

Start with [triage](../skills/triage/SKILL.md). It selects the skills and rules for the task.

| Goal | Start with | Then |
| --- | --- | --- |
| Define a product or feature. | [write-spec](../skills/write-spec/SKILL.md) | [Review and approve the spec](write-spec-adoption.md), then [plan-work](../skills/plan-work/SKILL.md). |
| Plan and implement a change. | [plan-work](../skills/plan-work/SKILL.md) | [tdd-loop](../skills/tdd-loop/SKILL.md), then [code-review](../skills/code-review/SKILL.md). |
| Diagnose a defect. | [investigate-bug](../skills/investigate-bug/SKILL.md) | [tdd-loop](../skills/tdd-loop/SKILL.md), then [code-review](../skills/code-review/SKILL.md). |
| Design or assess an interface. | [ui-design](../skills/ui-design/SKILL.md) or [ui-review](../skills/ui-review/SKILL.md) | Verify the rendered result. |
| Write project documentation. | [user-docs](../skills/user-docs/SKILL.md) or [dev-docs](../skills/dev-docs/SKILL.md) | Assess each audience with [documentation rules](../documentation/index.md). |
| Prepare a pull request. | [write-pr](../skills/write-pr/SKILL.md) | Request independent review. |

Use [chart-route](../skills/chart-route/SKILL.md) for a large task whose scope is not yet clear. Use [operator-docs](../skills/operator-docs/SKILL.md) when a project has operators.

The [complete skill directory](../skills/index.md) defines the current skills and their invocation rules. The [execution guide](../workflow/agent-execution.md) defines how agents work. [Safety rules](../workflow/safety.md) apply to every task.

## Specification writing

- [Write-spec design and overlap audit](write-spec-design.md).
- [Write-spec adoption and validation](write-spec-adoption.md).

## Evaluations

- Skill activation and behavior: [skill evaluation cases](skill-evaluation-cases.md).
- Engineering outcomes: [engineering agent evaluations](../evals/engineering/README.md).

## Contributing and checks

Use the [contribution guide](../CONTRIBUTING.md) to propose a change or [run repository checks](../CONTRIBUTING.md#run-the-checks).
The guide also describes the [validation workflow](../CONTRIBUTING.md#validate-workflow).

## Brand assets

[Browse the logos, icons, and banners](../assets/brand/README.md).
The asset guide covers colors, type, use, and licensing.

Return to the [project README](../README.md).
