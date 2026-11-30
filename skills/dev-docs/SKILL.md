---
name: dev-docs
description: "Create, update or verify developer onboarding, CONTRIBUTING, architecture overviews, build, test, debug and contribution instructions. Invoke explicitly or automatically when a change affects developer setup, conventions, architecture or development workflow."
---

# dev-docs

Use [project documentation rules](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/documentation/index.md) and [writing-check](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/writing-check/SKILL.md).

## Workflow

1. Identify contributor audience, supported version, repository boundaries and authoritative toolchain declarations.
2. Find or create a discoverable contributor entry point, such as CONTRIBUTING.md, linked from the README.
3. Cover setup, build, run, tests, debugging, contribution process, architecture and conventions. Link to existing source instructions.
4. Provide a concise repository map of components, responsibilities, boundaries and source paths. Link to ADRs and specifications.
5. Describe required checks before a pull request and CI gates using commands verified against scripts and workflows.
6. Use lockfiles, manifests and setup automation as version sources. Do not maintain copied version lists.
7. Explain how to propose changes when external contributions are accepted. Link to applicable security reporting and safe secrets setup.
8. Generate API, CLI and configuration reference from stable authoritative sources when tooling can do so accurately without substantial manual work. Otherwise verify handwritten reference against source.
9. Test applicable steps from a clean checkout through a first meaningful contribution. Check links, commands, configuration examples and outcomes.
10. Record execution evidence, unsupported steps as NOT RUN and any blockers. Request independent review and explicit owner approval. Do not self-approve.

## Subagents

Do not start subagents for this skill. Reason: one author owns each documentation change. Independent review remains separate.
See the [subagent guide](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/workflow/subagents.md).

## Completion

A new developer can prepare the environment, run checks, understand boundaries and make a first contribution without hidden instructions. Evidence proves each applicable step.

Do not repeat DKSTACK rules, code comments, generated references, ADRs or existing security policies. Link to them.
