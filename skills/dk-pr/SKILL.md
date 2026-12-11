---
name: dk-pr
description: "Use when you prepare, write, create or materially update a pull request. The body states the change, the evidence and the merge risk. Drafts locally with no OK. A push, a new pull request or an update needs an explicit OK. It does not review and never merges."
---

# Write a pull request

Use when you prepare a pull request, write its body, or when a material change makes the body
wrong.

This skill governs the preparation and the text of the pull request. It does not give a
verdict. It never merges. Preparation is not an independent review. Use the `dk-review` skill
or an independent reviewer for that. The review and merge rules stay in the `dk-review` skill
and in [review and merge](references/review-and-merge.md).

Use the `dk-plain` skill on the body.

This skill works alone. It does not need a plan or a review. Write the evidence that exists. Mark each check that did not run as NOT RUN.

A pull request from a bot, for example Renovate or Dependabot, needs no issue link and no
sections from this skill. See [pull requests from bots](references/review-and-merge.md#pull-requests-from-bots).

## Modes

- Draft only: write the title and the body in the chat or in a local file.
- Local preparation: also check the branch, as [before you publish](#before-you-publish) says.
- Readiness check: report if a pull request is ready for review. Check the body, the evidence
  and the branch. Do not change them.
- Publish: push the branch, create the pull request or update it on the code host.

Draft only, local preparation and the readiness check need no OK. Each publish action needs an
explicit OK for that action. Preparation does not give permission to publish. Do not publish
silently. A request for delivery to the `dk-deliver` skill is the OK to push the task branch and
to open or update its pull request.

Open a draft pull request for work that is not complete only with an OK. Do not say that such
work is ready to merge.

## In each mode

- Read the real diff and the commits, the base, the branch status, the related issues, the
  requirements and the project conventions. Write only what the diff shows.
- Keep secrets, private data, sensitive logs and confidential details out of the title, the body
  and the commits.

## Before you publish

- Check the branch status: uncommitted changes, files that you did not expect and a branch that
  differs from the base.
- If the change mixes unrelated work, recommend a split. Give the reason. Do not split the work
  yourself unless the person asks for it.

## Subagents

Do not start subagents for this skill. Reason: the body states your own evidence. For a new reader of the body, use the `dk-plain` skill.

## When to refresh

Update the body after a material change to the implementation. Update it again before review.
With an OK to update, read the current body and the new changes first. Keep the useful context
for the reviewer. Do not overwrite edits of other people that are not related to your change.

## Report to the person

Keep the report short. Give what you prepared, the true publication state and the links. Also
give the verification, the risks and the actions that are left.

## Sections

Use the sections below. Keep each section as short as the change allows. Remove a section that
would be empty.

The title is a conventional commit of 50 characters or fewer. See
[version control](references/version-control.md).
When the project uses issues, link each issue that the pull request covers. See
[review and merge](references/review-and-merge.md).

## Summary

State what changed and why it matters. Name the people who are affected, such as users or
developers. Describe the behavior and the effect on the architecture. Do not describe only the
files.

Help the reviewer: name the complex logic, the trade-offs, the limits and the places that need
the most attention. Link the issue, the specification, the acceptance criteria and the decisions
that apply.

Add a small visual only when it makes the change easier to see. You can use a diff sketch,
pseudocode, a call tree, a file tree, a diagram or a screenshot. Do not require a visual for a
trivial change. A trivial change can omit the visual.

## Evidence

Separate three kinds of statement. Use [verify-claim](references/verify-claim.md) to decide if a claim is verified.

- Verified: you ran the check, or you read a result for this change. Give the result.
- Unverified: you did not run the check. Say so.
- Known risk: a risk that remains. Name it.

Give the real state of each test, build, lint, type check and CI check: passed, failed,
skipped, unavailable or pending. Name each required check that did not run as NOT RUN. Do not
say that a check passed unless the result says that it passed. Do not invent a state.

A documentation-only change can have no test. Say why no test is needed.

Add one observability line to Evidence. Write `Observability: <events added or changed>` or
`Observability: none, <reason>`. A documentation-only change writes `Observability: none, docs only`.
For the logging rules, see the `dk-build` skill.

For a rendered UI change, add one visual verification line to Evidence. Write
`Visual verification: <PASS, FAIL or NOT RUN>, <evidence>`. Name the surfaces, the checks and the
evidence paths. A change with no rendered UI has no visual verification line. For the results, see the visual verification rules of the `dk-build` skill.

When tests prove the behavior, list those tests in Evidence.
[Review and merge](references/review-and-merge.md)
requires that list.

## Documentation impact

Record users, developers and operators separately. List affected paths and verification evidence. Give a short reason for each unaffected audience. State whether operator documentation applies. See the `dk-docs` skill.

## Risk and rollback

Consider the merge risk for every pull request.

When the risk is low, write one short sentence and name how to undo the change.

When the risk is not low, name the blast radius, compatibility, security, performance,
migration, deployment, operations, rollback and mitigation as they apply. Name the
documentation, configuration and release note changes. Do not use that long form when the risk is low.

## References

Put the issue link in this section. Add any other link the reader needs. If the issue link is
already in another section and you have no other link, remove this section.

## Examples

These examples show the shape. They are not repository facts.

### Small documentation change

Summary: The install page names the current release branch. A reader can follow the branch
without a second document.

Evidence: No test. The change is documentation. The project check is NOT RUN.
Observability: none, docs only.

Risk and rollback: Low risk. Revert this pull request.

References: Closes #12.

### Tested code fix

Summary: A failed call runs at most three times. Before the change, the call retried with no
limit. Callers receive the error after the third run.

Evidence: Verified: a test failed because the call retried past the third attempt. The same test
passed after the limit. The project check passed. Unverified: this change was not run on a
production host.
Observability: each run logs at Debug. The third failed run logs one Error.

Risk and rollback: Low risk. Revert this pull request. The old retry behavior returns.

References: Closes #18.

### High-risk change

Summary: The public client method gains a required argument. Existing callers do not compile
until they pass the argument.

Evidence: Verified: the unit tests passed after the callers in this repository were updated. The
migration check failed on one external example, and the failure is recorded. Unverified: the
project check is NOT RUN. Known risk: callers outside this repository still use the old method.
Observability: none, the change adds no logged behavior.

Risk and rollback: The blast radius is every external caller of the method. Migration: each
caller adds the argument. Rollback: revert this pull request before other projects release a
version that calls the new method. Mitigation: the changelog names the argument and the old call.

References: Closes #24. See the versioning page.
