---
name: write-spec
description: "Writes, revises or assesses a software specification before implementation: the problem, the scope, testable requirements with acceptance criteria that another agent can check at a public boundary, and the evidence of done. Tracks the status from draft to independent review to owner approval of an exact revision. Approval does not authorize implementation. Not for a small change with clear behavior. Triggers: write a spec, specification, product spec, feature requirements."
---

# Write a specification

You own a definition of what must be built and how to prove it, precise enough that two agents would build the same behavior. Do not change source code or configuration.

## Steps

1. Read the goal, the issue, the decisions, the code and the glossary, for example `CONTEXT.md`. When the intent is not clear, settle it first with the `clarify-idea` skill.
2. Fill the [template](references/spec-template.md). Give each section depth in proportion to the risk. The [small feature example](references/examples/small-feature.md) shows how short a simple specification can be.
3. Give each requirement a stable ID, such as R-001, and acceptance criteria, such as AC-001.
4. Name the critical path: the thinnest end-to-end flow that proves the product works. Keep the full scope, also the parts that come late.
5. Define the observable behavior: inputs, outputs, state changes, validation and errors. Name the invariants over each sequence of actions, and the failure modes that matter for the risk.
6. Write each acceptance criterion so that another agent can check it through a public boundary.
7. State the constraints and the interfaces. Leave the internal design to the implementer.

Never invent a requirement or an owner decision. Label each unsupported claim as an assumption. A final specification has zero open questions and zero blockers.

`node <skill folder>/scripts/check-spec.mjs <file>` checks only the structure: the metadata, the sections, the IDs and the status rules. A pass does not mean that the specification is ready.

## Review and approval

- Get an independent review with the [review checklist](references/review-spec.md). The author cannot review their own specification. Without it, the status stays DRAFT or BLOCKED.
- Only the owner approves, for an exact revision. A conversation, silence, a generated draft or an agent's message is not approval. Approval does not authorize implementation.
- A substantive change to an approved specification needs a new review and a new approval. Keep each approved revision, for example with a pinned commit. While a new draft waits, the approved text stays authoritative. Block approval when you cannot keep it. Implementation refers to the exact approved revision.
- Each write to an issue needs an explicit OK.

## Output

The place of the specification, its version, and one status:

- DRAFT: written, not reviewed, or changed after a review.
- BLOCKED: an open question, a blocker or a missing review stops progress.
- REVIEWED - AWAITING OWNER APPROVAL: an independent review found it ready.
- APPROVED: the owner approved this exact revision.

State the next authorized action. Mark each check that did not run as NOT RUN.
