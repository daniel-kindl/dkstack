---
name: write-spec
description: "Use when asked to write, draft, revise, or formalize a software specification for a feature, product, system, or integration before implementation. Produces a research-backed, testable and owner-approved specification. Triggers: write a spec, specification, product spec, feature requirements."
---

# Write a specification

Define **what** must be built and how the outcome will be proved. Do not start implementation or substitute a plan for a specification. Use the one adaptable [template](references/spec-template.md). The design baseline is [issue #396](https://github.com/daniel-kindl/dkstack/issues/396), decisions D1-D18.

## Input and scope

1. Read the owner's goal, applicable issue, agreed decisions, repository guidance, `CONTEXT.md`, existing specifications, interfaces and constraints.
2. Run [clarify-intent](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/clarify-intent/SKILL.md) to settle intent and domain language. Reuse an already confirmed clarification; do not repeat its grilling session. When an owner-owned decision remains, return to that skill.
3. Choose scope automatically: **project-level** for a new system or initial implementation; **tactical** for a bounded change to an existing system. Use the same template, with depth proportional to risk. Classify complexity as Low (local, known), Medium (multiple components or contracts), High (cross-system or material uncertainty), or Very High (multiple domains, substantial migration or irreversible risk). Take the highest applicable level; explain the classification briefly.
4. Find existing source-of-truth specifications and select one coherent outcome. Do not restate an entire product specification for a tactical change.

## Research and specification

1. Investigate uncertain technical claims independently in source, tests, documentation and authoritative current external references. Record source URLs, paths/versions and which claims each source supports. Mark unverified claims as draft assumptions, not facts. Never invent owner choices.
2. Use the project's ubiquitous language. Apply [domain-glossary](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/domain-glossary/SKILL.md); use [model-domain](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/model-domain/SKILL.md) when domain rules change. Name any needed `CONTEXT.md` update.
3. For structure or public contracts, use [apply-architecture](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/apply-architecture/SKILL.md). Use [write-adr](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/write-adr/SKILL.md) only for decisions that pass its ADR test. Use [chart-route](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/chart-route/SKILL.md) if the route remains unclear across sessions.
4. Complete all eight mandatory template sections and header metadata. Omit irrelevant *conditional* sections. Begin with problem, goal, use cases and boundaries; keep the implementation sequence brief. Distinguish requirements (R-001), constraints (C-001), documented owner decisions (D-001), assumptions (A-001), non-goals, and open questions (Q-001). IDs must remain stable through revisions.
5. For each applicable functional and non-functional requirement, state observable behavior, boundaries and measures. Include domain invariants, contract inputs/outputs, failure modes, retries, cancellation, security, performance and edge cases as relevant. Pair each requirement ID with a measurable acceptance criterion (AC-001) and a proof method; name exceptions explicitly. Check contradictory and duplicate requirements. Do not silently add scope.
6. Write an evidence-based definition of done that proves the *outcome*, not only a green API response or a passing build. Subsequent implementation links work and evidence to the exact approved revision and requirement IDs.

## Draft, review and approval

1. Persist a draft on the existing GitHub issue when supported; otherwise use a local file in the project's chosen specs location. If no approved baseline exists, the issue can hold a marked draft. Where an approved issue baseline exists, isolate proposed substantive changes in `DRAFT — NOT AUTHORIZED FOR IMPLEMENTATION` comments; use a separate branch for local-file revisions.
2. Evaluate readiness: **zero open questions, zero blockers**, all material claims sourced or explicitly resolved, all requirements testable and traceable, all applicable sections complete, no conflicts. Keep unresolved items visible but mark the specification **DRAFT**, never ready. Defined and constrained implementation discretion is not an unresolved spec question.
3. Obtain an **independent agent** [review-spec](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/review-spec/SKILL.md) review of the authored specification before presenting it for approval. The author cannot be the reviewer. Resolve every material finding and get renewed review. If no independent reviewer is available, mark **BLOCKED** and report it, not self-review.
4. Present the reviewed, persisted exact revision to the owner for **explicit approval**. Clarification, author access, silence, or independent review are not approval. No decomposition, [plan-work](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/plan-work/SKILL.md) or implementation before verified approval. Do not claim approval on behalf of the owner.

## Version and change control

- Version the document independently of product SemVer. Use `0.1`, `0.2`, etc. for drafts and `1.0` for the first approved revision; `1.1` for non-substantive edits; `2.0` for a substantive change after `1.x`. Never promote a proposed major revision until it is reviewed and owner-approved.
- Record author, date, revision, rationale, changed IDs, review evidence, exact approval reference and downstream work. Preserve prior approved snapshots: append-only full snapshot comments linked from GitHub issue history, or immutable Git commit/path references for local files. When Git is unavailable, retain separately named read-only dated full snapshots with hashes and a manifest; if preservation cannot be proved, block approval.
- Keep the current approved issue body authoritative while a substantive draft is pending. On approval, append the complete approved snapshot comment first, then update the issue body and revision history to point to it; if either write fails, mark the transition incomplete and do not authorize the new revision. Approval must name the exact version and snapshot, not merely the issue.
- Implementation changes within approved boundaries may proceed autonomously. Changes to approved scope, requirements, architecture, constraints or acceptance criteria require a substantive draft, new independent review and explicit owner reapproval; pause only affected work. Downstream issues and plans must reference the exact approved baseline and approval record.
- After approval, hand off to decomposition as needed and [plan-work](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/plan-work/SKILL.md). The skill does not generate executable work breakdown or conduct its own independent review. Apply [writing-check](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/writing-check/SKILL.md) to the artifact.

## Output

Return the durable specification link, version, status (DRAFT / BLOCKED / REVIEWED — AWAITING OWNER APPROVAL / APPROVED), complexity, evidence sources, approval or blocker references, and the next authorized action. Do not report unrun checks as PASS.
