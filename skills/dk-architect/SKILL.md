---
name: dk-architect
description: "Use when you design, evaluate or change the architecture of software: a new design, the evolution of an existing system, component boundaries, integrations, a refactoring strategy or an architecture decision. Read-only by default. Compares realistic options with their trade-offs, prefers simple monolith-first designs, and gives a recommendation or an ADR. Triggers: architecture, design this system, which approach, write an ADR."
---

# Design the architecture

Use when you design or evaluate the architecture of software. The result is a recommendation or a decision, not an implementation.

- To implement a planned change, use the `dk-build` skill.
- To refactor and keep the behavior, use the `dk-simplify` skill if it is installed.
- To assess the health of an existing system, use the `dk-audit` skill if it is installed.

This skill works alone. It needs no other skill, no network and no earlier step.

## Modes

- Exploration: find the possible designs for a problem.
- Comparison: compare two or more designs.
- Review: evaluate an existing or a proposed architecture.
- Decision record: write an architecture decision record (ADR).

Each mode is read-only by default. Do not change code or configuration. Write a file, for example an ADR or a diagram, only when the person asks for it. Do not commit, push, open a pull request or create an issue without an explicit OK for that action.

## Steps

1. Learn the context before you recommend a change. Find the functional needs, the constraints, the code, the infrastructure and the deployment. Find the skills of the team and the conventions of the project.
2. Find the approved requirements, the architecture decisions, the conventions and the explicit instructions of the person. Do not override one without telling the person. A change to an approved decision needs the owner's OK.
3. Keep the functional needs apart from the quality attributes: performance, reliability, security, maintainability, cost, operability and scalability. Give priority to the attributes that a real requirement needs.
4. Find the realistic options. When one approach is clearly sufficient, do not invent other options.
5. Evaluate each option against the [design rules](#design-rules) and the quality attributes that matter.
6. Validate each important assumption when it is practical. Use the code, the docs, a benchmark, a prototype or an experiment. A benchmark, a prototype or an experiment that changes files or the environment needs an OK.
7. Keep the known facts apart from the assumptions, the risks and the open questions.
8. Recommend one option. Say why it fits the real constraints, and what it costs.
9. Stop when the result is sufficient. Do not explore without an end. The result is sufficient when:
   - Each requirement has an answer.
   - Each important boundary and trade-off has a reason.
   - You stated the important uncertainty.

## Design rules

Use the [engineering standards](references/engineering-standards.md) where the project has no rule. Apply them to the decisions that the task affects:

- Start simple. Prefer one coherent deployable unit, a monolith, first. Use distribution, events or an advanced pattern only when a real need asks for it.
- Make boundaries clear: high cohesion, low coupling, explicit responsibilities, stable interfaces and dependencies that point in one clear direction.
- Prefer composition and useful abstractions to deep inheritance, speculative frameworks and early generalization.
- Use domain-driven design, SOLID, DRY and contracts where they help. Do not add architecture for ceremony.
- Data, when it applies: ownership, consistency, transactions, migrations, persistence, synchronization, retention and recovery.
- Communication: select synchronous calls, asynchronous calls, events or messages for the need and for the way that each can fail.
- Operations, in proportion: deployment, observability, configuration, secrets, maintenance, recovery and the work to operate the system.
- Security, where the design changes it: trust boundaries, authentication, authorization, privacy and least privilege.
- Evolution: prefer small and reversible decisions, compatibility and a credible migration path. Do not rewrite without a need.

## Subagents

Usually do the design yourself. The steps depend on each other.

For a hard investigation of security, data, performance or a distributed system, you can start one subagent for each topic. Give each a brief that is complete without your context:

- The problem, the constraints and the options.
- The topic to investigate, and the paths and docs to read.
- What to report: facts with their sources, risks and open questions. A word limit, for example 400 words.
- This line: "Report to me only. Do not change files, commit, push or post."

Start each subagent with tier large, effort high. The `dk-delegate` skill maps each tier to a model. Do not tell a subagent which option you prefer. Check each fact that your recommendation depends on at its source. You own the result.

If you cannot start subagents, investigate the topics one at a time.

## Output

Give the result that the request needs. A simple decision needs no document.

- A short recommendation: the option, the reason and the main trade-off.
- A comparison: a table of the options against the quality attributes that matter, then the recommendation.
- A diagram of the components or the data flow, when it makes the design clearer than text.
- An ADR, when the person asks for one or the project records decisions in ADRs. Use the ADR format of the project. If it has none, use these sections: Context, Decision, Options, Consequences.

In each result, give:

- The facts, the assumptions, the risks and the open questions, each kept apart.
- The checks that you made, and the assumptions that you could not check.
