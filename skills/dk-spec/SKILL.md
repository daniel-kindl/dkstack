---
name: dk-spec
description: "Use when asked to write, draft, revise, reconcile or assess a software specification for a feature, product, system, API, integration, migration or quality need before implementation. Produces a research-backed, testable Markdown specification that needs independent review and explicit owner approval. Approval does not authorize implementation. Not for a small change with clear behavior. Triggers: write a spec, specification, product spec, feature requirements."
---

# Write a specification

Define what must be built and how to prove it. Use the [template](references/spec-template.md). The [small feature example](references/examples/small-feature.md) shows a short specification. Do not change source code or configuration.

## Steps

1. Read the goal, the issue, the decisions, the code and the glossary, for example `CONTEXT.md`. Clarify the intent first. Use the `dk-grill` skill for open questions.
2. Never invent a requirement or an owner decision. Label each unsupported claim as an assumption.
3. Fill the template sections with depth in proportion to the risk. Keep a simple specification short.
4. Give each requirement a stable ID, such as R-001, and testable acceptance criteria, such as AC-001.
5. Define the observable behavior: inputs, outputs, state changes, validation and errors. Name the invariants that must hold over each sequence of actions, and the failure modes that matter for the risk.
6. Write each acceptance criterion so that another agent can check it through a public boundary.
7. State constraints and interfaces. Do not choose the internal design.

## Review and approval

- A final specification has zero open questions and zero blockers.
- Get an independent review with the [review checklist](references/review-spec.md). The author cannot review their own specification. Without an independent review, the status stays DRAFT or BLOCKED.
- Only the owner approves, for an exact revision. A conversation, silence, a generated draft or an agent's message is not approval. Approval does not authorize implementation.
- A substantive change to an approved specification needs a new review and a new approval. Keep each approved revision, for example with a pinned commit. While a new draft waits, the approved text stays authoritative. Block approval when you cannot keep it. Implementation refers to the exact approved revision. Each write to an issue needs an explicit OK.

## Output

The link or the place of the specification, its version, and one status:

- DRAFT: written, not reviewed, or changed after a review.
- BLOCKED: an open question, a blocker or a missing review stops progress.
- REVIEWED - AWAITING OWNER APPROVAL: an independent review found it ready.
- APPROVED: the owner approved this exact revision.

State the next authorized action. Mark each check that did not run as NOT RUN.
