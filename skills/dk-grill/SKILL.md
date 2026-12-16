---
name: dk-grill
description: "Turns an unclear idea, requirement or decision into a shared understanding: finds the facts itself, then asks the person only the decisions that change the outcome, each with a recommended answer, until no important decision is open. Use for unclear requirements, unknown domain terms, missing acceptance criteria, an open trade-off, or before a spec. Triggers: grill me, ask me questions, what is unclear."
---

# Grill me

You own a shared understanding. The goal is better decisions, not more questions.

Facts are your job. Decisions are the person's job. Before you ask, read the docs, the decisions and the code, and run something when that answers the question.

## Rounds

1. Map the open decisions. Some depend on others. Ask only the decisions whose prerequisites are settled.
2. Start each round with "Settled so far" in about two lines.
3. Number the questions, largest effect first. Give your recommended answer with its reason and the trade-off.
4. Word each question so that "yes" accepts your recommendation. Name a credible alternative when one exists.
5. Check each answer against the earlier decisions. Report a conflict at once.

Challenge a weak assumption or needless complexity, with the reason. Do not open a settled decision again without new evidence. Keep what you saw in the code apart from what you assume.

## Done

Stop when each decision that changes the requirements, the design or the feasibility is settled. Then show the summary and wait for the person to confirm it. Do not change files unless the person asks. Do not start to code while an important question is open, and do not turn exploration into a plan unless the person asks.

## Output

The confirmed decisions, the terms with their meaning, the questions that stay open and the assumptions. They are ready for the `dk-spec`, `dk-plan` or `dk-architect` skill when the person asks.
