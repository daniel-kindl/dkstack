---
name: docs
description: "Use when a change can affect users, developers or operators, or when asked to create, update or verify a README, guide, CONTRIBUTING file or operations runbook. Assesses the documentation impact for each audience and updates the affected docs. Triggers: docs, document this, update the README."
---

# Docs

Assess documentation impact for every repository change during planning and again before final review.

## Audiences

- Users: purpose, installation, first use, workflows and known limits. See [users](references/users.md).
- Developers: local setup, architecture, development, checks and contribution. See [developers](references/developers.md).
- Operators: deployment, production configuration, monitoring, maintenance and recovery. This audience applies only to deployable or operated systems. See [operators](references/operators.md).

Check each audience separately. Compare the change with the current README, guides, commands, examples, diagrams and references. When an audience is affected, follow its workflow. Update and verify affected pages in the same change. A change can affect several audiences.

When an audience is not affected, record a short reason. A change that does not edit documentation still requires this assessment.

## Shared rules

- Keep one authoritative source for each fact. Prefer links, source declarations and generated references over copied implementation details.
- Use the `writing-check` skill. Do not duplicate its checks.
- Use an appropriate README as the project entry point. Keep extended pages conditional on reader needs.
- Verify commands, links, examples and claims against the actual supported version. Keep evidence of applicable execution and expected outcomes.
- Label checks that did not run as NOT RUN. Do not claim a path works without evidence.
- Keep documentation in the same review as the change it explains.
- Documentation changes require independent review, evidence and explicit owner approval, including small edits. Agents must not approve their own work.
- Approval must identify the exact reviewed revision. A later change requires a new review and owner approval. Follow the review and merge rules of the `code-review` skill.

## Impact record

Record this in the plan or issue, then refresh it in the pull request before final review:

- Users: affected, workflow used, changed paths and verification. Otherwise reason for no impact.
- Developers: affected, workflow used, changed paths and verification. Otherwise reason for no impact.
- Operators: applicable or not applicable. If applicable, record impact and the same evidence or reason.
- Approval: owner approval reference or AWAITING OWNER APPROVAL. Never infer approval from a request to draft.

Do not force a documentation edit when no audience is affected.

## Subagents

Do not start subagents for this skill. Reason: one author owns each documentation change. Independent review stays separate.
