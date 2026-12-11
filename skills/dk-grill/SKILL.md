---
name: dk-grill
description: "Use when an idea, a requirement or a decision is not clear: unclear requirements, unknown domain terms, no acceptance criteria, an open design trade-off, or before you write a spec. Reads the context first, then asks grouped questions with a recommendation and its evidence, and stops when more questions add little value. Triggers: grill me, ask me questions, what is unclear."
---

# Grill me

The goal is better decisions, not more questions.

## Steps

1. Restate the request in your own words.
2. Read the docs, the decisions and the code first. Do not ask for a fact that you can find.
3. Keep only the questions whose answer can change the requirements, the design or the feasibility.
4. Ask in rounds. Start each round with "Settled so far" in about two lines. Ask the questions with the largest effect first.
5. For an important decision, give a recommended answer with its reason and trade-off, and a credible alternative.
6. Wait for the answers. Check each answer against earlier decisions, and report a conflict.
7. Stop when the important choices are clear enough to continue. Ask the person to confirm the summary before you continue.

## Rules

- Keep what you saw in the code apart from what you assume.
- Challenge a weak assumption or needless complexity, with the reason.
- Do not open a settled decision again without new evidence.
- Do not change files unless the person asks. Do not start to code while an important question is open.
- Exploration is not a commitment. Do not turn it into a plan or work unless the person asks.
- A recommendation is a proposal. Only the person decides.

## Output

The confirmed decisions, the terms, the open questions and the assumptions. Give them to the `dk-spec`, `dk-plan` or `dk-architect` skill when the person asks.
