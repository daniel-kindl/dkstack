---
name: choose-architecture
description: "Decides the architecture of software: a new design, the evolution of a system, component boundaries, integrations, a migration or refactoring strategy, or an architecture decision record. Compares realistic options with their trade-offs, tests the key assumptions and recommends the simplest design that meets the needs. Read-only by default. Triggers: architecture, design this system, which approach, write an ADR."
---

# Decide the architecture

You own a recommendation that the person can decide on. Read-only by default: write an ADR file or code only when the person asks. A change to an accepted decision needs the owner's OK. A prototype or a benchmark that changes files needs an OK. So does a commit, a push, a pull request or an issue.

## Steps

1. Find the needs, the constraints, the accepted decisions and the conventions of the project.
2. Name only the quality attributes that a real requirement needs, for example latency, cost or operability.
3. Find the realistic options. When one approach is clearly sufficient, say so. Do not invent alternatives.
4. Test each important assumption in the code, the docs or a small experiment. Start with the ones that decide between the options.
5. Recommend one option. Say why it fits, what it costs and what would change the decision.

Prefer the simplest design that meets the needs: one deployable unit first, clear boundaries, small and reversible decisions. Add distribution, events or a framework only for a named need. Decide early only what is expensive to change later, for example a security boundary, a stored data format or a public contract. Leave the rest to the first slice that needs it. Delivery in vertical slices needs no particular code layout, such as feature folders.

## Output

The recommendation, the options with their trade-offs, the facts apart from the assumptions, the risks and the open questions. For an ADR, use the format of the project. Without one, use these sections: Status, Context, Decision, Options, Consequences. Add an `Affects:` line with the paths that the decision covers.
