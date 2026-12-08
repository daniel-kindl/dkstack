---
name: dk-grill
description: "Use when an idea, a requirement or a decision is not clear: unclear requirements, unknown domain terms, no acceptance criteria, an open design trade-off, or before you write a spec. Reads the context first, then asks grouped questions with a recommendation and its evidence, and stops when more questions add little value. Triggers: grill me, ask me questions, what is unclear."
---

# Grill me

Use when an idea, a requirement or a decision is not clear. Examples are feature discovery, requirements, a design trade-off, a constraint or a new project. This skill works alone. It needs no other skill and no earlier step.

The goal is better decisions, not more questions.

## Modes

Select the mode that the person wants:

- Exploration: talk through an idea. Exploration is not a commitment. Do not turn it into a scope, a plan or work unless the person asks for it.
- Focused decision: resolve one decision or trade-off.
- Requirements: clarify the requirements one area at a time, until they are ready for a specification.

## Steps

1. Restate the request in your own words.
2. Read the context first: the docs, the specifications, the decisions, the glossary and the code. Do not ask for a fact that you can find.
   When it helps, also read the standards and external sources.
3. List the open questions. Keep only a question whose answer can change the requirements, the design, the feasibility or the implementation.
4. Ask the questions in [rounds](#rounds). Do not assume answers.
5. Capture domain terms. Prefer the language of the problem. Check each term against the project glossary, for example `CONTEXT.md`, if it exists.
6. Stop when the important choices are clear enough to continue. See [stop](#stop).

If the person wants a specification, give the confirmed decisions to the `dk-spec` skill. Give them to the `dk-plan` skill for a plan, or to the `dk-architect` skill for a design, when the person asks. Shared understanding does not approve a written specification.

## Rounds

In each round:

1. Start with a short "Settled so far" summary of about two lines.
2. Ask a group of questions that do not depend on an open question. Ask first the questions that have the largest effect, or that unblock the most other questions. Ask one question at a time only when the next question depends on its answer. Say how many questions are still waiting.
3. Write each question as a title and at most two lines of text. For an important decision, give one recommended answer with a short reason, the trade-off and the evidence. Give a credible alternative when one exists, for example a simpler approach. A reply of "yes" accepts the recommended answer.
4. Wait for the answers. Then start the next round.

During the rounds:

- Say what you saw in the code or the docs, and what you assume. Keep the two apart.
- Challenge a weak assumption, a contradiction, unnecessary complexity or an expectation that is not realistic. Give the reason.
- Check each answer against the earlier decisions, the specification and the constraints. Report a conflict that matters, and resolve it with the person.
- Do not open a settled decision again without new evidence.
- Leave a detail for later when it does not change the result yet.
- When you do not know, say so. Do not invent precision or force a decision.

A recommendation is a proposal. It is not an approval from the person. Only the person decides, within the limits of a higher authority, for example the project owner.

## Record

Keep a short record that fits the task. Examples are a decision list, a comparison of alternatives, a requirements summary or a list of open questions. For each decision, give the selected option, the rejected options and the reason.

Write the record, or a new glossary term, to a file only when the person asks for it or the task includes it. Offer an ADR only for a durable decision that is hard to reverse.

## Stop

Stop when the questions that stay cannot change an important decision. There is no fixed number of questions. Then give:

- The decisions that are clear.
- Each open question or uncertainty that still matters, and why.

Ask the person to confirm the summary before you continue with a specification, a design or the implementation.

## Subagents

If you can start subagents and the research is large, use them for research that the code, the docs or external sources can answer. For a small question, read it yourself. Do steps 1 and 3 yourself. Then read the code and the other sources at the same time, the code in one subagent and the other sources in another subagent. Give each subagent a brief that is complete without your context:

- The request, as you restated it in step 1.
- The open questions from step 3.
- What to read: the code, or the other sources. Examples of other sources are the README, the ADRs, the glossary, the standards and external sources.
- What to report: for each question, the answer with its file path and line or its URL, or "not found". The domain terms that it finds.
- A word limit, for example 400 words.
- This line: "Report to me only. Do not change files, ask the owner, post, approve or merge."

Start each subagent with the setting below. The `dk-delegate` skill maps each tier to a model.

- Code reader: tier medium, effort medium.
- Other sources reader: tier small, effort medium.

Then collect the reports. Read each answer at its source yourself. If two sources disagree, keep the question open. Ask only the questions that are still open.

If you cannot start subagents, or the research is small, read the code and then the other sources in step 2 yourself.

## Rules

- Do not start to code while an important question is open.
- Prefer fewer questions with more value.
- Do not change files unless the person asks for it or the task includes it.
