---
name: dk-plan
description: "Use when you plan a feature, a bug fix, a refactor, a migration, an integration or a milestone before you implement it. Writes a plan with the goal, the acceptance criteria, cohesive increments that put tests first, scoped verification, risks and approval gates. A plan does not authorize implementation. Not needed for a small change that one tested increment covers. Triggers: plan this, break this down, implementation plan."
---

# Plan work

Turn an approved goal into a plan. Another agent must be able to do the plan without the original conversation.

Put the plan where the task asks: in the chat, in a file, or with an explicit OK in an issue or a pull request.

This skill works alone. It does not need a specification.
Use the best input that exists: a specification, an issue or the request in the chat.
For complex or high-risk work, prefer an approved specification. You can suggest the `dk-spec` skill. A clear task does not need a specification first.
If the specification is a draft or is not approved, say so in the plan. Do not wait for approval unless the owner asks for it.

A plan is not a commitment. It does not authorize implementation, and it does not give permission to create issues or pull requests.

## Modes

- Create: write a new plan.
- Refine or update: change a plan when the facts change.
- Assess: report the problems of a plan. Do not change it.

## Documentation impact

Before planning increments, assess users, developers and operators separately. Use the `dk-docs` skill if it is installed. Record why an audience is unaffected. Recheck the assessment before final review.

## Steps

1. Find the goal, the acceptance criteria, the non-goals, the constraints and the known facts. If a requirement that changes the plan is not clear, ask before you plan. You can use the `dk-grill` skill. Invent no goal, acceptance criterion, dependency or decision. If the issue lists domain invariants, take them as acceptance criteria.
2. Read the context: the code, the build and test setup, the dependencies, the integration boundaries and the work that exists. Do not plan work again that is done.
3. Divide the work into increments. Each increment is cohesive, has a purpose and can be verified alone. Do not add phases or tasks that do not help the work. See [small steps](references/small-steps.md).
   - For each increment, write its dependencies, its risks and how to verify it.
   - Write full details only for the items that the known facts support. For the later items, write only the outcome.
   - Follow the Git conventions of the project. If it has none, plan each increment as a logical conventional commit.
   - Assess logging against the logging rules of the `dk-build` skill. Write the result in the `Observability:` entry.
   - For a change to a rendered UI, plan the visual verification checks of the `dk-build` skill. Write them in Verification.
4. Put the tests before the behavior changes, as the `dk-build` skill says. Adapt the order to the risk and to the practice of the project, and give the reason.
5. Plan the verification of each increment for its real impact. Name the unit, integration, end-to-end, static, build and compatibility checks that apply. Do not plan a full check of the repository by default.
6. Order the increments by their real technical dependencies. Mark the increments that can run in parallel with no edits to the same files.
7. Mark each step that needs an explicit OK. Examples: a destructive change, a publication, sensitive configuration and a deploy. Near the start, write the major risks, the assumptions and the external dependencies. Also write the actions that you cannot undo.
8. Map each acceptance criterion to a test or a check in the plan. Make sure that no item adds scope that nobody asked for. Do not plan unrelated refactors, dependency upgrades or speculative additions.
9. After each increment, if its result shows a new fact, change the later items. Keep the approved scope. Explain each change that matters. Ask before a change that has large consequences.
10. Before you report, compare the plan with the issue, the commits and the check results.

## Plan format

Use these headings. Add details only when they are necessary.

```markdown
# Plan: <name>
Issue: <reference or none>

## Goal
## Acceptance criteria
## In scope
## Out of scope
## Dependencies and constraints
## Risks and approval gates
## Decisions and open questions
## Increments

### 1. <short outcome>
Depends on: none
Parallel: <yes, with which increments, or no>
Proposed commit: feat(scope): summary
Tests first:
Work:
Verification:
Observability: <events added or changed, or none>
Needs OK: <the action that needs an explicit OK, or none>
Criteria covered:
Done when: <the result that you can observe>
```

Write `none` when the increment needs no event.

Each increment must have a purpose and a result that you can verify. An instruction to write code alone is not an increment. When you learn more, change the increment boundaries.

Add a diagram only when it makes the order of the increments or the structure clearer than the text.

Use the plan to show progress, for example with a short status for each increment. Do not require an external task system.

## More than one task

A plan can cover more than one task, for example a milestone. The plan issue is the issue in the `Issue` field. Follow the issue conventions of the project and what the person wants for the delivery. Do not force one issue, one branch and one pull request for each task.

When the project uses one issue for each task, and the person gives an explicit OK to create issues and set their relations:

- Open each task issue as a sub-issue of the plan issue.
- Write the task issue in the heading of each increment of that task, for example `### 2. Export the file (#161)`.
- Set the order as "blocked by" relations. When an increment depends on an increment of a different task, its task issue is blocked by that other task issue.

If the `Issue` field is `none`, there is no parent. With the same OK, still set the "blocked by" relations between the task issues.

## Delegation

When parallel agents can do parts of the plan, name each part, its owner, its files and its limits. Plan the check that joins the results. The `dk-delegate` skill selects the agents.

## Subagents

If you can start subagents, use them for the checks that do not depend on each other. In step 10, compare the plan with the issue, with the commits and with the check results. Do the three comparisons at the same time, each in its own subagent. Give each subagent a brief that is complete without your context:

- The plan text.
- The source for its comparison: the issue text, the list of commits, or the check results.
- The full text of steps 8 to 10.
- What to report, and a word limit, for example 300 words.
- This line: "Report to me only. Do not change the plan, commit, push, post, approve or merge."

Start each subagent with the setting below. The `dk-delegate` skill maps each tier to a model.

- Plan against the issue: tier medium, effort medium.
- Plan against the commits: tier small, effort low.
- Plan against the check results: tier small, effort low.

Collect the reports. Check each difference that a report gives against its source before you change the plan. If you cannot find the difference in the source, do not change the plan for it, and say so. Then update the plan yourself.

If you cannot start subagents, do the steps one at a time in the order of this skill.

## When a piece is missing

The steps expect an issue, automated checks and a place for the plan. If a piece is missing, use its fallback below. In the plan or in your report, say which fallback you used and why.

- No issue: write `none` in the `Issue` field. In step 1, take the goal and the acceptance criteria from the person who asked for the plan. If you cannot find them, ask. Do not invent them.
- No automated checks: run the project checks locally if you can, and record the real result. If you cannot run a check, record it as NOT RUN. A check that did not run is not a pass.
- You cannot write the plan where the task asks, or you have no OK for it: give the plan in your report. Say why. Ask where to put it.

## Boundaries

- Stay inside the issue scope. Do not add work that the issue does not allow.
- Follow the approved design, the module boundaries, the project conventions and the engineering standards. Report a conflict. Do not change the design silently.
- Record a design risk in the plan only when
  [stewardship](references/stewardship.md)
  says to analyze. Do not add that record for ordinary work.
- Only plan, unless someone also asks you to do the work.
- Do not tell the project which models, agents, languages, tools or repository hosts to use.
- Do not use a plan in place of the issue, the tests, the source code or the permanent documentation.
- Do not invent a commit identifier, a test result or a decision.
- Obey the hard limits in the project's `AGENTS.md`.
