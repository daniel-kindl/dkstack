# Review a specification

Use this review when the [write-spec steps](../SKILL.md) ask for an independent review of a draft specification. The review checks the authored draft, not an implementation diff.

## Who reviews

- The reviewer must be independent of the author. An author cannot review their own specification.
- If an independent reviewer is not available, report the review as NOT RUN. The status of the specification stays DRAFT.
- A review is not owner approval.

## Steps

1. Check the exact revision and that the draft is kept apart from the approved text.
2. Check completeness, scope, sources, measurable criteria, trace links, risks, consistency, feasibility and testability. Make the depth match the complexity and the risk.
3. Check that each requirement links to an acceptance criterion and an evidence method.
4. Require zero open questions and zero blockers. Look for hidden ones: a value to decide later, a vague word, or an assumption that is hard to reverse.
5. After a small fix, check only the changed lines and what depends on them. After a large change, do each step again.

## Findings

Report each finding with the requirement ID, the problem, why it matters and a fix. Quote the specification line.

## Verdict

Report READY FOR OWNER APPROVAL or REQUEST CHANGES, with the evidence. If the review cannot complete, report INCOMPLETE and say what is missing. A review is not owner approval.
