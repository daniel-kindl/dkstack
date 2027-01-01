# dkstack

Skills for AI coding agents, from the question to the pull request.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.svg">
  <img src="assets/brand/header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

[![Release: read the latest version and notes](https://img.shields.io/github/v/release/daniel-kindl/dkstack?style=flat-square&logo=github&logoColor=c7f36b&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/releases/latest)
[![License: MIT](https://img.shields.io/github/license/daniel-kindl/dkstack?style=flat-square&labelColor=111814&color=111814)](LICENSE)
[![Checks: read the latest result for pushes to main](https://img.shields.io/github/actions/workflow/status/daniel-kindl/dkstack/validate.yml?branch=main&event=push&style=flat-square&label=checks&labelColor=111814&color=111814)](https://github.com/daniel-kindl/dkstack/actions/workflows/validate.yml?query=branch%3Amain+event%3Apush)

dkstack is a set of 22 [Agent Skills](https://agentskills.io/specification) that give a coding agent the workflows of a careful engineering team. The agent already knows how to write code. dkstack tells it how to finish the job. Understand the problem first. Prove the result where the user sees it. Get an independent review. Stop only at a real end state.

Each skill owns one responsibility, has a clear end, and works alone. A typo fix stays as fast as a typo fix. A hard bug or a risky change gets the investigation and the proof that it needs.

[Website](https://daniel-kindl.github.io/dkstack/) · [Install](#install) · [Use](#use) · [Skills](#skills) · [Update](#update) · [Get help](#get-help)

## What changes

- **The agent proves before it claims.** It writes evidence that fails before the change and passes after it. The evidence sits where a user or a caller sees the behavior. A build or a green unit test is not proof that the feature works.
- **It delivers working software in thin vertical slices.** The first slice does one real thing from end to end. Each next slice adds one capability and is proved through the real path before the next starts. The plan stays coarse past the next slice and changes with what each slice teaches.
- **It finds the cause before the fix.** `debug-failure` builds a reproduction first, then disproves hypotheses until one cause explains every symptom.
- **It cannot grade its own work.** An agent that did not write the change reviews the exact head. The implementer does not change the acceptance tests to make them pass. It challenges them with evidence.
- **It owns the task to a real end state.** `deliver-change` ends in exactly one state: `READY_TO_MERGE`, `LOCAL_COMPLETE`, `AWAITING_REVIEW` or `BLOCKED`. It never merges.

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

To see the skills before you install them, run `npx skills add daniel-kindl/dkstack --list`. To pin a release, use its tag in a tree URL:

```bash
npx skills add https://github.com/daniel-kindl/dkstack/tree/v3.0.0
```

With no tag, the command installs from `main`, which can have changes that are not released yet.

Then ask your agent to use the [set-up-dkstack](skills/set-up-dkstack/SKILL.md) skill once. It proposes an `AGENTS.md` from [sample-AGENTS.md](sample-AGENTS.md) with the hard limits and the facts of your project, and it makes each agent client read that file. It shows all changes in one list and applies them only after your OK. Only when you ask, it applies type and priority labels and GitHub settings.

## Use

Describe the outcome. You do not need to name a skill. The agent reads the skill descriptions and loads the one that fits, for example:

| You say | The agent uses | You get |
| --- | --- | --- |
| "Why does the March report show the wrong total?" | `debug-failure` | The root cause with a reproduction command. No files change. |
| "dk fix the negative price bug" | `deliver-change` | A failing test, the fix, an independent review, and a pull request that is ready to merge, or local commits. |
| "Implement the CSV export, do not commit" | `build-change` | The change with red and green evidence and the checks that ran. |
| "Review this branch" | `review-change` | `APPROVE`, `REQUEST CHANGES` or `INCOMPLETE` for one exact head SHA. |
| "Make the tests faster for agents" | `set-up-checks` | Proven run and check commands in a `## Verification` section of `AGENTS.md`. |

To let the agent select explicitly, start the request with `dk`, for example `dk make this faster`. Name a skill to use it directly. A client that supports slash commands shows it as a command, for example `/review-change`.

## Skills

Each skill works alone. No skill is a required step before another skill, and no skill needs another skill to be installed.

### Deliver

[deliver-change](skills/deliver-change/SKILL.md) owns a change from the request to a verified, independently reviewed result. It builds, proves, gets a review, fixes the findings and proves again. On GitHub it ends with an open pull request that is ready to merge. Otherwise it ends with local commits. It never merges, force-pushes or pushes to the default branch. To get only the code change, use `build-change` or say "do not commit".

### Build and fix

| Skill | What it owns |
| --- | --- |
| [build-change](skills/build-change/SKILL.md) | One change in behavior, with failing evidence first and a check of the real software. |
| [debug-failure](skills/debug-failure/SKILL.md) | The root cause of a failure: a reproduction, hypotheses disproved one by one, then a fix with a regression test if you ask. |
| [review-change](skills/review-change/SKILL.md) | One verdict on one exact revision. It reports every place of a defect at once, and checks that the tests can fail and were not weakened. |
| [simplify-code](skills/simplify-code/SKILL.md) | Simpler code with the same observable behavior, proved by tests that pass before and after. |
| [optimize-performance](skills/optimize-performance/SKILL.md) | A measured gain: baseline, profile, one change, measure again, keep only real gains. |
| [fix-risks](skills/fix-risks/SKILL.md) | Fixes for the security and reliability risks that matter most, each with a failure-path test. |
| [set-up-checks](skills/set-up-checks/SKILL.md) | How agents run, exercise and verify the project. Changes nothing when the setup is sufficient. |

### Decide before you build

Each of these skills ends with no open question.

| Skill | What it owns |
| --- | --- |
| [clarify-idea](skills/clarify-idea/SKILL.md) | A shared understanding. It finds the facts itself and asks you only the decisions, until no question is open. Say "grill me". |
| [write-spec](skills/write-spec/SKILL.md) | A testable specification, from draft to independent review to your approval. |
| [plan-slices](skills/plan-slices/SKILL.md) | Thin vertical slices that each add a working, verifiable capability, in the order of risk and dependencies. |
| [choose-architecture](skills/choose-architecture/SKILL.md) | A recommendation between realistic options, or an ADR. |
| [audit-codebase](skills/audit-codebase/SKILL.md) | An honest picture of the risks in an existing system. Read-only. |

### Design

| Skill | What it owns |
| --- | --- |
| [design-ui](skills/design-ui/SKILL.md) | A UI design made with you: discovery, alternatives, prototypes and the `PRODUCT.md` and `DESIGN.md` context. You keep the significant decisions. |
| [review-ui](skills/review-ui/SKILL.md) | Findings about a UI or a design artifact, with evidence from a render when one is possible. |

### Support

| Skill | What it owns |
| --- | --- |
| [pick-skill](skills/pick-skill/SKILL.md) | The one skill that fits a request, and what the request allows. |
| [write-pr](skills/write-pr/SKILL.md) | A pull request that tells the reviewer the truth about the evidence and the risk, with nothing private in it. |
| [update-docs](skills/update-docs/SKILL.md) | Docs that are true now and that a new reader can follow from start to end. |
| [write-clearly](skills/write-clearly/SKILL.md) | Text that leads with the point and keeps each risk. A project can require the strict ASD-STE100 profile. |
| [delegate-work](skills/delegate-work/SKILL.md) | When a helper pays, its brief, parallel work, a second opinion, and the check of what comes back. |
| [set-up-dkstack](skills/set-up-dkstack/SKILL.md) | The dkstack setup of a project, and the move from an older version. See [Install](#install). |

### Learn

[dk-learn](skills/dk-learn/SKILL.md) makes you a more capable engineer, not a faster one. It asks you to predict, trace, design or defend before it explains. It checks your reasoning, teaches the gap, then gives you a new problem to solve alone. It works on your real code, pull requests and incidents, and reads the project only. An optional private file, `~/.dkstack/learning.md`, keeps short notes between sessions. Only you start it, for example `/dk-learn make me defend this PR`. No agent or workflow selects it.

The skills that can change code analyze only, until you ask for the change.

## Update

Installed skills do not update by themselves. To get the latest skills, run:

```bash
npx skills update
```

`npx skills update` updates only the skills that you have. To also install the new skills of a release, run `npx skills update --discover`. For a project installation, `--prune` also removes the skills that a release deleted. To remove a skill from a global installation, run `npx skills remove -g <skill>`.

Read the [release notes](https://github.com/daniel-kindl/dkstack/releases) before you update to a new major version.

### Version 3

In version 3, the skills had names with `dk-`, for example `dk-build`. Each skill now has a plain name, and the old names have no alias. To move a project, install the new skills, then ask your agent to set up dkstack. It finds the old names and proposes the new ones.

### Version 2

Version 3 replaced `dk-setup`. That skill is now `set-up-dkstack`. To move a project, follow the steps in [ADR 0003](docs/adr/0003-v3-skill-catalog.md#migration).

### Version 1

Version 1 was a set of rules and skills that agents read online from the `v1` branch.
The `v1` branch is frozen. Projects that point to it keep working, but `v1` gets no more changes.
To move to the skills, follow the steps in [ADR 0002](docs/adr/0002-installable-skills.md#migration). In step 2, use the `set-up-dkstack` skill in place of `dk-setup`.

## Get help

[Open an issue](https://github.com/daniel-kindl/dkstack/issues) for a question, a problem or a proposed change.
Include your agent, the dkstack version and what you expected.
Report security concerns through the [security policy](SECURITY.md).

## Changes

To contribute, start with an issue and the [contribution guide](CONTRIBUTING.md).
Daniel Kindl ([@daniel-kindl](https://github.com/daniel-kindl)) owns dkstack and approves each change.

## License

[MIT](LICENSE). The [asset guide](assets/brand/README.md#license-and-sources) records the font license and artwork sources.
