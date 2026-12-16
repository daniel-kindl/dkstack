# dkstack

Skills for AI coding agents, from the question to the pull request.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.svg">
  <img src="assets/brand/header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

[![Release: read the latest version and notes](https://img.shields.io/github/v/release/daniel-kindl/dkstack?style=flat-square&logo=github&logoColor=c7f36b&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/releases/latest)
[![License: MIT](https://img.shields.io/github/license/daniel-kindl/dkstack?style=flat-square&labelColor=111814&color=111814)](LICENSE)
[![Checks: read the latest result for pushes to main](https://img.shields.io/github/actions/workflow/status/daniel-kindl/dkstack/validate.yml?branch=main&event=push&style=flat-square&label=checks&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/actions/workflows/validate.yml?query=branch%3Amain+event%3Apush)

dkstack is a set of 21 [Agent Skills](https://agentskills.io/specification) for software work.
Use each skill alone, in any order, or in a chain. You install the skills in your project. Each skill folder is complete and works with no network access.

[Install](#install) · [Skills](#skills) · [Update](#update) · [Get help](#get-help)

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
npx skills add https://github.com/daniel-kindl/dkstack/tree/v3.0.0
```

The command installs from `main` when you give no tag. `main` can have changes that are not released yet.

Then ask your agent to use the [dk-init](skills/dk-init/SKILL.md) skill once. It does these steps:

- It proposes `AGENTS.md` from [sample-AGENTS.md](sample-AGENTS.md), with the skills, the hard limits and the facts of your project. For a project that has a dkstack setup, it proposes only the differences.
- It makes each agent client read `AGENTS.md`.
- Only when you ask, it applies the type and priority labels and the GitHub settings: squash merge, rulesets, secret scanning and more.

The skill shows each change first and applies it only after your OK. It changes a label or a setting only after you name it. It does not commit or open a pull request without your OK.

## Skills

Each skill works alone. Use only the skills that your task needs. No skill is a required step before another skill.

To let the agent select the skill, use [dk](skills/dk/SKILL.md). A client that supports slash commands can show it as `/dk`.

### Delivery

[dk-deliver](skills/dk-deliver/SKILL.md) owns a task from the request to a verified result. It builds the change, proves it, gets an independent review and fixes the findings. On GitHub it ends with an open pull request that is ready to merge. For any other remote, or no remote, it ends with local commits. It never merges, force-pushes or pushes to the default branch.

`dk` sends a request for a finished change, for example `/dk fix this` or `/dk implement X`, to `dk-deliver`. To get only the code change, use `/dk build` or say "do not commit".

### Workflow

The skills often run in this order. For example, use `dk-build` with no plan, or `dk-review` with no specification.

| Skill | What it does |
| --- | --- |
| [dk-grill](skills/dk-grill/SKILL.md) | Asks grouped questions until the intent and the terms are clear. |
| [dk-spec](skills/dk-spec/SKILL.md) | Writes a testable specification for review and owner approval. |
| [dk-plan](skills/dk-plan/SKILL.md) | Splits the work into small increments that you can verify. |
| [dk-build](skills/dk-build/SKILL.md) | Builds the change, normally with a failing test first. |
| [dk-review](skills/dk-review/SKILL.md) | Reviews one revision and gives one outcome: approve, request changes or incomplete. |
| [dk-docs](skills/dk-docs/SKILL.md) | Updates the docs for users, developers and operators, from verified behavior. |
| [dk-pr](skills/dk-pr/SKILL.md) | Writes the pull request body with the evidence and the risk. It never merges. |

### Engineering

| Skill | What it does |
| --- | --- |
| [dk-audit](skills/dk-audit/SKILL.md) | Assesses the health and the risks of an existing system. Read-only. |
| [dk-debug](skills/dk-debug/SKILL.md) | Reproduces a failure and finds the root cause. Fixes it only with your OK. |
| [dk-architect](skills/dk-architect/SKILL.md) | Compares design options and recommends one. Read-only by default. |
| [dk-simplify](skills/dk-simplify/SKILL.md) | Refactors to make code simpler and keeps the behavior. |
| [dk-harden](skills/dk-harden/SKILL.md) | Ranks security and reliability risks and fixes them with failure-path tests. |
| [dk-optimize](skills/dk-optimize/SKILL.md) | Measures, changes and compares performance. |
| [dk-factory](skills/dk-factory/SKILL.md) | Sets up how agents run, exercise and verify the project, with fast checks and protected acceptance tests. Changes nothing when the setup is sufficient. |

The engineering skills that can change code analyze only, until you give an OK to change code.

### Design

| Skill | What it does |
| --- | --- |
| [dk-design](skills/dk-design/SKILL.md) | Designs or refines a UI with you: discovery, alternatives, wireframes, prototypes and the `PRODUCT.md` and `DESIGN.md` design context. You keep the significant decisions. |
| [dk-critique](skills/dk-critique/SKILL.md) | Critiques and verifies a UI or a design artifact with evidence, on a render when it can. Read-only unless you ask for fixes. |

### Support

- [dk-init](skills/dk-init/SKILL.md) sets up a project, checks a setup, or moves a project from v1 or v2. See [Install](#install).
- [dk-write](skills/dk-write/SKILL.md) writes and edits text that people read: reports, pull requests, issues, docs and messages. It leads with the point, keeps each risk and cuts the rest. A project rule can require the strict ASD-STE100 profile.
- [dk-delegate](skills/dk-delegate/SKILL.md) says when to start a subagent, what brief to give it and which model tier to use.

A skill names another skill in text. It does not link to a file outside its own folder.

## Update

Installed skills do not update by themselves. To get the latest skills, run:

```bash
npx skills update
```

`npx skills update` updates only the skills that you have. To also install the new skills of a release, run `npx skills update --discover`. For a project installation, `--prune` also removes the skills that a release deleted. To remove a skill from a global installation, run `npx skills remove -g <skill>`.

Read the [release notes](https://github.com/daniel-kindl/dkstack/releases) before you update to a new major version.

### Version 2

Version 3 replaces `dk-setup` with `dk-init`, and has no `dk-setup` alias. It adds seven skills. To move a project, follow the steps in [ADR 0003](docs/adr/0003-v3-skill-catalog.md#migration).

### Version 1

Version 1 was a set of rules and skills that agents read online from the `v1` branch.
The `v1` branch is frozen. Projects that point to it keep working, but `v1` gets no more changes.
To move to the skills, follow the steps in [ADR 0002](docs/adr/0002-installable-skills.md#migration). In step 2, use the `dk-init` skill in place of `dk-setup`.

## Get help

[Open an issue](https://github.com/daniel-kindl/dkstack/issues) for a question, a problem or a proposed change.
Include your agent, the dkstack version and what you expected.
Report security concerns through the [security policy](SECURITY.md).

## Changes

To contribute, start with an issue and the [contribution guide](CONTRIBUTING.md).
Daniel Kindl ([@daniel-kindl](https://github.com/daniel-kindl)) owns dkstack and approves each change.

## License

[MIT](LICENSE). The [asset guide](assets/brand/README.md#license-and-sources) records the font license and artwork sources.
