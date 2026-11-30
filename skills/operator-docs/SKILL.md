---
name: operator-docs
description: "Create, update or verify operational documentation for projects with self-hosted or production deployment. Invoke explicitly or automatically when a change affects deployment, runtime configuration, monitoring, backup, restore, upgrades or recovery. Skip projects without an operator audience."
---

# operator-docs

Use [project documentation rules](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/documentation/index.md) and [writing-check](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/writing-check/SKILL.md).

## Applicability

Use this skill only when people deploy or operate the project in self-hosted or production environments. Record why it does not apply to a library or tool without an operational audience. Do not invent an operator role.

## Workflow

1. Identify supported deployment environment, operator responsibilities, product version and authoritative deployment configuration.
2. Link operator docs from the right entry points. Keep them separate from user and developer instructions.
3. Cover deployment, operational configuration, running, monitoring, backup, restore, upgrades, risks and troubleshooting. Mark a procedure not applicable when the system has no such capability.
4. For common operational failures, document indicators, logs or health signals, diagnosis and an actionable recovery path.
5. Explain safe defaults, secrets handling and private vulnerability reporting where applicable. Link to existing policies.
6. Generate operator reference material from stable schemas or tool metadata when feasible. Otherwise verify handwritten reference against its authoritative source.
7. Verify deployment, health checks, maintenance, backup, restore, upgrade and recovery in a safe authorized test environment. Never test destructive recovery in production.
8. Record environment, version, commands, observed outcomes, skipped checks and unresolved risks.
9. Update affected instructions with the same change. Require independent review and explicit owner approval. Do not self-approve.

## Subagents

Do not start subagents for this skill. Reason: one author owns each documentation change. Independent review remains separate.
See the [subagent guide](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/workflow/subagents.md).

## Completion

An operator can deploy, verify operation, monitor, maintain and recover the supported system without undocumented steps. Do not claim completion where applicable procedures remain unverified.
