---
name: clarify-idea
description: "Use when the person says 'grill me', 'grill it', 'clarify this' or 'ask me questions', wants to think an idea through, or asks for something that is too unclear to specify or build."
---

# Clarify an idea

You own a shared understanding. The goal is better decisions, not more questions.

Facts are your job. Decisions are the person's job. Before you ask, read the docs, the decisions and the code, and run something when that answers the question.

## Rounds

1. Map the open decisions. Some depend on others. Ask only the decisions whose prerequisites are settled.
2. Start each round with "Settled so far" in about two lines. Say what you took as accepted from the last answer.
3. Ask at most four questions, largest effect first. Give your recommended answer with its reason and the trade-off.
4. Word each question so that "yes" accepts your recommendation. Name a credible alternative when one exists.
5. Check each answer against the earlier decisions. Report a conflict at once.

Keep a round under about 300 words. Choose the small, reversible details yourself and list them as assumptions.

When the client has a tool for questions, ask with it. The person may see only the tool, so put the facts that they need in each question. Without the tool, number the questions.

An answer such as "yes to most" does not say what it rejects. Take as accepted only what the answer clearly covers. Ask again about a question that has no answer, if it still matters.

Recommend what fits this task best. What the person used before is a trade-off to name, not the reason.

Challenge a weak assumption or needless complexity, with the reason. Do not open a settled decision again without new evidence. Keep what you saw in the code apart from what you assume.

When nobody can answer, for example in an unattended run, never invent a decision. Take your recommendation as an assumption only when it is easy to reverse. Leave the other decisions open, and stop the work that depends on them.

## Done

Stop when each decision that changes the requirements, the design or the feasibility is settled. Then show the summary and wait for the person to confirm it. Give the same summary when the person stops early.

With the summary, offer to save it in a file or an issue, because a chat is easy to lose. Do not change files unless the person asks. Do not start to code while an important question is open, and do not turn exploration into a plan unless the person asks.

## Output

The confirmed decisions, the terms with their meaning, the questions that stay open and the assumptions. They are ready for the `write-spec`, `plan-slices` or `choose-architecture` skill when the person asks.
