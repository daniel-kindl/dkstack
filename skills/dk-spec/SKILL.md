---
name: dk-spec
description: "Use when asked to write, draft, revise, reconcile or assess a software specification for a feature, product, system, API, integration, migration or quality need before implementation. Produces a research-backed, testable Markdown specification that needs independent review and explicit owner approval. Approval does not authorize implementation. Not for a small change with clear behavior. Triggers: write a spec, specification, product spec, feature requirements."
---

# Write a specification

Define what must be built and how to prove its outcome.
Use the single adaptable [template](references/spec-template.md). The [examples](references/examples/small-feature.md) show it for a [small feature](references/examples/small-feature.md), an [integration](references/examples/integration.md) and a [new product](references/examples/new-product.md). [check-spec.mjs](scripts/check-spec.mjs) checks the structure of a specification.
Do not start implementation or substitute a plan for a specification.
This skill works alone. It needs no other skill and no earlier step.

## Modes

- Create: write a new specification.
- Refine: improve a draft or change an approved specification.
- Reconcile: find and resolve conflicts between a specification and other specifications, decisions or the current behavior.
- Assess: report the problems of a specification. Do not change it.

In each mode, do not change source code or repository configuration.

## Inputs and scope

1. Read the owner goal, issue, prior decisions, existing specifications, code and `CONTEXT.md`.
2. Clarify the intent before authoring. Ask the open questions yourself, or use the `dk-grill` skill.
3. Choose project-level scope for a new system. Choose tactical scope for an existing bounded change.
4. Classify complexity and explain the choice.

Reuse confirmed clarification. Return owner-owned uncertainties to clarification without inventing decisions.
Put real user outcomes first. Challenge a requirement or a complexity that no user outcome needs.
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

Use the domain terms of the project glossary, for example `CONTEXT.md`, if it exists.
Record required glossary updates when terminology changes.

Record a durable, hard-to-reverse decision as an ADR when the project keeps ADRs.

Keep requirements, constraints, assumptions, decisions, non-goals and questions distinct.
Use stable identifiers such as R-001, C-001, A-001, D-001, Q-001 and AC-001.
Separate mandatory behavior, preferences, assumptions and exclusions.
Define the observable behavior: inputs, outputs, state changes, validation and errors.
Specify security, reliability, accessibility, performance, compatibility and resource limits when they apply.
Cover the edge cases that matter for the risk: invalid input, failures, concurrency, boundaries and recovery.
When they apply, define API contracts, schemas, data ownership, persistence, lifecycle and compatibility.
State the necessary constraints and interfaces. Do not choose the internal design too early.
Keep the important alternatives and the reason for each choice. Do not repeat the full discussion.
Write acceptance criteria that you can observe and test. Do not use vague words, invented targets or tests that depend on one implementation.
Keep a simple specification short. Link to material that exists. Do not copy it.
Keep the high-level sequence short. Detailed work breakdown belongs to the `dk-plan` skill.

## Draft and review

1. Persist the draft. With an explicit OK to write to the issue, use the existing issue. Otherwise use the project's local specification file, or give the draft in the chat.
2. Resolve every open question and blocker before claiming readiness. Record the other unknowns and external dependencies.
3. Obtain an independent [specification review](references/review-spec.md).
4. Resolve findings, then present the exact revision for explicit owner approval.
5. Report the state of the specification. The owner decides when the work starts.

A final specification has zero open questions and zero blockers.
Independent review checks feasibility, scope, evidence, traceability, risks, consistency, testability and completeness. Make the depth of the review match the complexity and the risk.
An author cannot review their own specification.
If independent review cannot occur, the status stays DRAFT or BLOCKED. Do not claim a self-review passed.
Clarification, silence, a conversation, a generated draft and an agent account are never owner approval.
Owner approval of a specification does not authorize implementation. The start of the work is a separate decision.
Use the `dk-plain` skill before presenting text.

## Version and change control

Use major.minor document versions, separate from product SemVer.
Use 0.1 and later minor drafts before first approval.
Use 1.0 for the first independently reviewed and owner-approved version.
Use later minor versions for non-substantive edits.
A substantive approved-scope change needs a proposed major revision, new review and owner reapproval.
Show each material change in a revision. Do not expand the scope silently.

Keep the current approved text authoritative while a substantive draft is pending.
Mark proposed drafts `DRAFT`.
This ASCII status has the same meaning as the owner-approved draft marker.

Each write to an issue needs an explicit OK for that action: a comment, an edit of the body or a new issue.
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

Do not start subagents to write the specification. Reason: one author owns it.

The independent review is the one exception. If you can start subagents, start a separate reviewer for it, as the independent review loop of the `dk-delegate` skill says. Give it the specification and [review-spec.md](references/review-spec.md). The reviewer must not have written the specification. Start it with tier large, effort high. The `dk-delegate` skill maps each tier to a model. If you cannot start subagents, ask another agent session or a person for the review.

## Output

Return the durable link, document version, complexity, evidence and review/approval references.
Use one status to describe the actual state:

- DRAFT: written, not reviewed, or changed after a review.
- BLOCKED: an open question, a blocker or a missing review stops progress.
- REVIEWED - AWAITING OWNER APPROVAL: an independent review found it ready.
- APPROVED: the owner approved this exact revision.

State the next authorized action. Approval does not authorize implementation. Mark checks that did not run as NOT RUN.
