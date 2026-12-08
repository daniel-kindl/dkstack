# dkstack

Skills for AI coding agents, from the question to the pull request.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.svg">
  <img src="assets/brand/header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

[![Release: read the latest version and notes](https://img.shields.io/github/v/release/daniel-kindl/dkstack?style=flat-square&logo=github&logoColor=c7f36b&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/releases/latest)
[![License: MIT](https://img.shields.io/github/license/daniel-kindl/dkstack?style=flat-square&labelColor=111814&color=111814)](LICENSE)
[![Checks: read the latest result for pushes to main](https://img.shields.io/github/actions/workflow/status/daniel-kindl/dkstack/validate.yml?branch=main&event=push&style=flat-square&label=checks&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/actions/workflows/validate.yml?query=branch%3Amain+event%3Apush)

dkstack is a small set of [Agent Skills](https://agentskills.io/specification) for one workflow.
You install the skills in your project. Each skill folder is complete and works with no network access.

[Install](#install) · [Workflow](#workflow) · [Update](#update) · [Get help](#get-help)

## Install

The [skills CLI](https://github.com/vercel-labs/skills) installs the skills. It needs Node.js.
From your project directory, run:

```bash
npx skills add daniel-kindl/dkstack
```

The CLI asks which skills and which agents to use. To install all skills without questions, run:

```bash
npx skills add daniel-kindl/dkstack --skill '*' -y
```

To see the skills before you install them, run:

```bash
npx skills add daniel-kindl/dkstack --list
```

To pin a release, use its tag in a tree URL, for example:

```bash
npx skills add https://github.com/daniel-kindl/dkstack/tree/v2.0.0
```

The command installs from `main` when you give no tag. `main` can have changes that are not released yet.

Then ask your agent to use the [dk-init](skills/dk-init/SKILL.md) skill once. It does these steps:

- It proposes `AGENTS.md` from [sample-AGENTS.md](sample-AGENTS.md), with the workflow, the hard limits and the facts of your project. For a project that has a dkstack setup, it proposes only the differences.
- It makes each agent client read `AGENTS.md`.
- Only when you ask, it applies the type and priority labels and the GitHub settings: squash merge, rulesets, secret scanning and more.

The skill shows each change first and applies it only after your OK. It changes a label or a setting only after you name it. It does not commit or open a pull request without your OK.

## Workflow

The table shows the full order. Each skill also works alone, so use only the steps that your task needs.
For example, use `dk-build` with no plan, or `dk-review` with no specification.

| Step | Skill | What it does |
| --- | --- | --- |
| 1 | [dk-grill](skills/dk-grill/SKILL.md) | Asks questions in rounds until the intent and the terms are clear. |
| 2 | [dk-spec](skills/dk-spec/SKILL.md) | Writes a testable specification for review and owner approval. |
| 3 | [dk-plan](skills/dk-plan/SKILL.md) | Splits the work into small increments that put tests first. |
| 4 | [dk-build](skills/dk-build/SKILL.md) | Runs the red, green, refactor cycle. |
| 5 | [dk-review](skills/dk-review/SKILL.md) | Reviews standards, specification and blast radius, and gives one verdict. |
| 6 | [dk-docs](skills/dk-docs/SKILL.md) | Updates the docs for users, developers and operators. |
| 7 | [dk-pr](skills/dk-pr/SKILL.md) | Writes the pull request body with the evidence and the risk. |

Three skills support the other skills:

- [dk-init](skills/dk-init/SKILL.md) sets up a project once. See [Install](#install).
- [dk-plain](skills/dk-plain/SKILL.md) applies clear writing rules from ASD-STE100 to all text. A project rule can require the strict ASD-STE100 profile.
- [dk-delegate](skills/dk-delegate/SKILL.md) says when to start a subagent, what brief to give it and which model tier to use.

A skill names another skill in text. It does not link to a file outside its own folder.

## Update

Installed skills do not update by themselves. To get the latest skills, run:

```bash
npx skills update
```

Read the [release notes](https://github.com/daniel-kindl/dkstack/releases) before you update to a new major version.

### Version 1

Version 1 was a set of rules and skills that agents read online from the `v1` branch.
The `v1` branch is frozen. Projects that point to it keep working, but `v1` gets no more changes.
To move to the skills, follow the steps in [ADR 0002](docs/adr/0002-installable-skills.md#migration).

## Get help

[Open an issue](https://github.com/daniel-kindl/dkstack/issues) for a question, a problem or a proposed change.
Include your agent, the dkstack version and what you expected.
Report security concerns through the [security policy](SECURITY.md).

## Changes

To contribute, start with an issue and the [contribution guide](CONTRIBUTING.md).
Daniel Kindl ([@daniel-kindl](https://github.com/daniel-kindl)) owns dkstack and approves each change.

## License

[MIT](LICENSE). The [asset guide](assets/brand/README.md#license-and-sources) records the font license and artwork sources.
