---
name: choose-architecture
description: "Use when the person asks 'which approach', 'which stack', for an architecture, a system design or an ADR, or when a technical choice is expensive to change later."
---

# Choose the architecture

You own a recommendation that the person can decide on. Read-only by default: write an ADR file or code only when the person asks. A change to an accepted decision needs the owner's OK. A prototype or a benchmark that changes files needs an OK. So does a commit, a push, a pull request or an issue.

## Options

1. Find the needs, the constraints, the accepted decisions and the conventions of the project.
2. Name only the quality attributes that a real requirement needs, for example latency, cost or operability.
3. Ask the person what only they know and what can change the recommendation. Wait for the answers before you recommend.
4. Find the realistic options. When one approach is clearly sufficient, say so. Do not invent alternatives.
5. Test each assumption that decides between the options, in the code, the docs or a small experiment.
6. Recommend one option. Say why it fits, what it costs and what would change the decision.

Recommend what fits this need best. What the project or the person used before is a trade-off to name, not the reason.

## Simplest first

Prefer the simplest design that meets the needs: one deployable unit first, clear boundaries, small and reversible decisions. Add distribution, events or a framework only for a named need. Decide early only what is expensive to change later, for example a security boundary, a stored data format or a public contract. Leave the rest to the first slice that needs it.

## Output

The recommendation, the options with their trade-offs, the facts apart from the assumptions, and the risks. Word the decision so that "yes" accepts your recommendation.

No other question stays open. Each one ends as a fact that you found, a decision of the person, an assumption that is easy to reverse, or out of scope. An assumption that changes the recommendation when it is wrong is an open question. Ask it first, and do not recommend yet. If no answer comes, say that the decision is blocked.

For an ADR, use the folder, the next number and the format of the project. Without a format, use these sections: Status, Context, Decision, Options, Consequences. Add an `Affects:` line with the paths that the decision covers. The status is Proposed until the person decides.
