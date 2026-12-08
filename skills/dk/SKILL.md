---
name: dk
description: "Use when the person asks dkstack for an outcome and does not name a skill, or names an action such as dk review, dk debug or dk build. Finds the installed dkstack skills, selects one skill that owns the result, and adds other skills only when they are needed. Every dkstack skill also works without this skill. Triggers: dk, use dkstack, which dkstack skill."
---

# dkstack

Use this skill to send a request to the dkstack skill that fits it. This skill is an interface. It is not a required step, and it gives no permission. Every dkstack skill works directly, without this skill.

A client that supports slash commands can show this skill as `/dk`. Other clients use it by name or from the request.

This skill works alone. It needs no other skill, no network and no program.

## Find the skills

Use the skill list of your client to find the installed skills. Use only the skills that are installed. Read the name and the description of each `dk-` skill.

Do not use a fixed list of skills. The installed set can be smaller or larger than you expect.

## Select the skill

1. Find the outcome that the person wants, the context, and what the person allowed you to do.
2. If the person names an action, for example `dk review`, use the skill for that action.
3. Otherwise, select the skill whose description matches the outcome best. Do not select by a keyword only.
4. Ask a question only when the answer changes the skill or the risk. For a small doubt, use the most likely skill and say so.

## One primary skill

Select one primary skill. It owns the work and the result.

Add a supporting skill only when the evidence, the risk or the complexity needs it. For example, a large change can need the `dk-plan` skill before the `dk-build` skill. A supporting skill gives its expertise to the primary skill. It does not own the result.

Do not run a skill twice for the same work.

## Run the work

- Run dependent work in order. Run independent work at the same time only when all of these are true:
  - The client supports it, and the work gains from it.
  - No two parts change the same files.
- Load the context when you need it: the project rules first, then the related source and tests, then the references of each skill.
- Each skill keeps its own rules for its own part of the work. When two skills have rules for the same action, the stricter rule applies. No skill gives permission that the person did not give. Do not change code, publish or do an external action without the OK that each skill needs.
- At each handoff, give the next skill the decisions, the findings and the progress so far. Keep a short summary of them in the session, so that they stay after an interruption or a context compaction. Write the summary to a file only when the person allows it.

## When a skill is missing

If the skill that fits is not installed:

1. Do the work with the normal capabilities of the agent, if it is safe.
2. Tell the person which skill is missing and what is less complete without it.
3. Do not say that the missing skill ran.

## When a step fails

1. Find the cause of the failure.
2. Try again only when it is safe.
3. Continue the work that the failure does not affect.
4. Stop when a necessary capability or a necessary check is not available. Report what is done and what is not done.

## Subagents

Do not start subagents for this skill. Reason: this skill only selects skills. Each selected skill decides about subagents in its own Subagents section.

## Report

The primary skill writes the result. Do not add a second report of the same result.

- For a simple request, add nothing.
- For work with more than one skill, say which skills ran and the role of each.
- Say each fallback and each important limit.

Do not change or replace the verdict of an independent review.
