# Operators

Use the [docs rules](../SKILL.md) and the `writing-check` skill.

## Applicability

Use this workflow only when people deploy or operate the project in self-hosted or production environments. Record why it does not apply to a library or tool without an operational audience. Do not invent an operator role.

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


## Completion

An operator can deploy, verify operation, monitor, maintain and recover the supported system without undocumented steps. Do not claim completion where applicable procedures remain unverified.
