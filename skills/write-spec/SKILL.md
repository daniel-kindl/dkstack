---
name: write-spec
description: "Use when the person asks to write, revise or check a specification, or when a product or feature needs exact requirements before anyone builds it. Not for a small change with clear behavior."
---

# Write a specification

You own a definition of what must be built and how to prove it, precise enough that two agents would build the same behavior. Do not change source code or configuration.

## Questions first

1. Read the goal, the issue, the decisions, the code and the glossary, for example `CONTEXT.md`. Find the facts yourself.
2. List each decision that changes the behavior, also the choices of taste.
3. Ask the owner these decisions before the review starts, each with your recommendation. When the intent is not clear, use the `clarify-idea` skill.

Each question ends as a fact that you found, a decision of the owner, an assumption that is easy to reverse, or out of scope. A question that comes up later, for example in the review, ends the same way.

Never invent a requirement or an owner decision, and never hide a question in an assumption. When only the owner can answer and no answer comes, the status is BLOCKED.

## Draft

1. Fill the [template](references/spec-template.md). Give each section depth in proportion to the risk. The [small feature example](references/examples/small-feature.md) shows how short a simple specification can be.
2. Give each requirement a stable ID, such as R-001, and acceptance criteria, such as AC-001.
3. Name the critical path: the thinnest end-to-end flow that proves the product works. Keep the full scope, also the parts that come late.
4. Define the observable behavior: inputs, outputs, state changes, validation and errors. Name the invariants over each sequence of actions, and the failure modes that matter for the risk.
5. Write each acceptance criterion so that another agent can check it through a public boundary.
6. State the constraints and the interfaces. Leave the internal design to the implementer.

`node <skill folder>/scripts/check-spec.mjs <file>` checks only the structure: the metadata, the sections, the IDs, the status rules and the open questions. A pass does not mean that the specification is ready.

## Review and approval

- Get an independent review with the [review checklist](references/review-spec.md). The author cannot review their own specification. Without it, the status stays DRAFT.
- Fix the findings and get a review of the new revision. After a small fix, the reviewer checks only the changed lines and what depends on them.
- Stop after 3 rounds, or 5 for high risk. Then give the owner each finding that stays as a decision, with your recommendation. The last review checks only the changes from these answers.
- Between the rounds, write to the owner only when they must decide something.
- Only the owner approves, for an exact revision. A conversation, silence, a generated draft or an agent's message is not approval. Approval does not authorize implementation.
- A substantive change to an approved specification needs a new review and a new approval. Keep each approved revision, for example with a pinned commit. While a new draft waits, the approved text stays authoritative. Block approval when you cannot keep it. Implementation refers to the exact approved revision.
- Each write to an issue needs an explicit OK.

## Output

The place of the specification, its version, and one status:

- DRAFT: written with no open question, and not reviewed, or changed after the review.
- BLOCKED: waits for an answer that only the owner can give. This is a stop, not an end.
- REVIEWED - AWAITING OWNER APPROVAL: an independent review found it ready.
- APPROVED: the owner approved this exact revision.

List the choices that you made for the owner, each with its reason. State the next authorized action. Mark each check that did not run as NOT RUN. For BLOCKED, ask each question again, with your recommendation.
