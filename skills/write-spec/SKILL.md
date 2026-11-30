---
name: write-spec
description: "Use when asked to write, draft, revise, or formalize a software specification for a feature, product, system, or integration before implementation. Produces a research-backed, testable specification that needs independent review and explicit owner approval. Triggers: write a spec, specification, product spec, feature requirements."
---

# Write a specification

Define what must be built and how to prove its outcome.
Use the [single adaptable template](references/spec-template.md).
The approved design is [issue #396](https://github.com/daniel-kindl/dkstack/issues/396), decisions D1-D18.
Do not start implementation or substitute a plan for a specification.

## Inputs and scope

1. Read the owner goal, issue, prior decisions, existing specifications, code and `CONTEXT.md`.
2. Apply [clarify-intent](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/clarify-intent/SKILL.md) before authoring.
3. Choose project-level scope for a new system. Choose tactical scope for an existing bounded change.
4. Classify complexity and explain the choice.

Reuse confirmed clarification. Return owner-owned uncertainties to clarification without inventing decisions.
Do not rewrite the entire product specification for a tactical change.

Use the most severe applicable complexity level:

- Low: local changes with known contracts.
- Medium: several components or changed contracts.
- High: cross-system dependencies or material uncertainty.
- Very High: several domains, major migration, or hard-to-reverse impact.

## Research and specification

1. Verify technical claims against code, tests, documentation and current authoritative references.
2. Apply existing domain language, models and architectural decisions.
3. Complete the eight template sections, with depth proportional to risk.
4. Link each requirement to measurable acceptance criteria and an evidence method.
5. Check correctness, consistency, failure modes, edge cases and traceability.

Record sources with paths, versions or URLs. Label unsupported claims as draft assumptions.
Never invent requirements or owner decisions.

Apply [domain-glossary](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/domain-glossary/SKILL.md) to terminology.
Use [model-domain](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/model-domain/SKILL.md) for changed domain rules.
Record required `CONTEXT.md` updates when terminology changes.

Use [apply-architecture](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/apply-architecture/SKILL.md) for structural changes.
Use [write-adr](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/write-adr/SKILL.md) only for qualifying durable decisions.
Use [chart-route](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/chart-route/SKILL.md) when a large effort needs multi-session uncertainty mapping.

Keep requirements, constraints, assumptions, decisions, non-goals and questions distinct.
Use stable identifiers such as R-001, C-001, A-001, D-001, Q-001 and AC-001.
Describe applicable interfaces, invariants, security, performance, compatibility, failures and dependencies.
Keep the high-level sequence short. Detailed work breakdown belongs to [plan-work](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/plan-work/SKILL.md).

## Draft and review

1. Persist the draft in the existing issue when supported. Otherwise use the project's local specification file.
2. Resolve every open question and blocker before claiming readiness.
3. Obtain independent [review-spec](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/review-spec/SKILL.md) review.
4. Resolve findings, then present the exact revision for explicit owner approval.
5. Start decomposition and planning only after verified approval.

A final specification has zero open questions and zero blockers.
Independent review checks feasibility, scope, evidence, traceability, risks and completeness.
An author cannot review their own specification.
If independent review cannot occur, report BLOCKED. Do not claim a self-review passed.
Clarification, silence and an agent account are never owner approval.
Use [writing-check](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/writing-check/SKILL.md) before presenting text.

## Version and change control

Use major.minor document versions, separate from product SemVer.
Use 0.1 and later minor drafts before first approval.
Use 1.0 for the first independently reviewed and owner-approved version.
Use later minor versions for non-substantive edits.
A substantive approved-scope change needs a proposed major revision, new review and owner reapproval.

Keep the current approved text authoritative while a substantive draft is pending.
Mark proposed drafts `DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION`.
This ASCII status has the same meaning as the owner-approved draft marker.

For issue-backed specifications, preserve every approved full snapshot in a separate append-only comment.
Link explicit owner approval to the exact version and snapshot.
After approval, update the issue body and revision history to point to that snapshot.
Do not authorize a new baseline if its snapshot or issue update failed.

For local files, preserve approved revisions through pinned commit and file references.
Without version control, use dated full snapshots with hashes and a manifest.
Block approval when a prior approved revision cannot be preserved.

Record author, date, revision, rationale, changed IDs, review, approval and linked downstream work.
Implementation issues and plans must reference the exact approved revision and approval evidence.
Suspend only affected work when a substantive revision awaits renewed approval.
Local implementation choices inside approved boundaries do not need a new specification.

## Subagents

Do not start subagents for this skill.
Reason: one author owns the specification, while another agent must review it independently.
See the [subagent guide](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/workflow/subagents.md).

## Output

Return the durable link, document version, complexity, evidence and review/approval references.
Use DRAFT, BLOCKED, REVIEWED AWAITING OWNER APPROVAL or APPROVED to describe the actual state.
State the next authorized action. Mark checks that did not run as NOT RUN.
