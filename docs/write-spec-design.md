# Write-spec design and overlap audit

Source of owner decisions: [#396, D1-D18](https://github.com/daniel-kindl/dkstack/issues/396). The approved design is the source of truth for this implementation.

## Sources and boundaries

- [ISO/IEC/IEEE 29148](https://www.iso.org/standard/72089.html) informs unambiguous, verifiable and traceable requirements; consult the applicable licensed standard rather than assuming this summary is normative text.
- [Agent Skills specification](https://agentskills.io/specification) governs portable naming, metadata and skill layout.
- [Agent Skills evaluation guidance](https://agentskills.io/skill-creation/evaluating-skills) informs positive and negative activation/behavior checks.
- [dkstack skills index](../../skills/index.md) and [evaluation guide](../skill-evaluation-cases.md) govern existing client policy and test infrastructure.

## Existing responsibilities

| Existing skill | Owns | write-spec owns |
| --- | --- | --- |
| triage | Skill routing | No additional router |
| clarify-intent | Owner intent and rounds | Consume confirmed answers and return unresolved choices |
| chart-route | Multi-session uncertainty map | Consume settled context |
| domain-glossary and model-domain | Language, boundaries and invariants | Reference the model and its rules |
| apply-architecture and write-adr | Architecture checks and durable decisions | Describe chosen high-level impact |
| review-spec | Independent comparison and findings | Author the reviewable artifact |
| plan-work | Executable test-first increments | Outcome and high-level sequence only |
| writing-check | Text quality | Supply clear technical content |

A specification cannot be self-approved by its author. Document syntax checks do not replace independent review or owner approval.

## Design choices

- Same eight headings for tactical, product and integration specifications; omit conditional sections, not mandatory headings.
- Complexity: use the maximum of scope, coupling, uncertainty and irreversibility. High and Very High require deeper research and more failure scenarios, never additional mandatory headings.
- Approval uses an exact version and snapshot reference. GitHub comments and local files are preserved by workflow policy, not cryptographic immutability.
- Local non-Git fallback uses separate dated complete snapshots and recorded hashes; without demonstrable preservation, do not advance approved status.

## Adoption and maintenance

Read [adoption and examples](write-spec-adoption.md) for executable structural checks and rollout.

Keep skill source in `skills/write-spec/`, update routes and activation cases on any trigger change, and run `npm run check:skills`, `npm run check:skill-evals`, `npm run bundle:skills`, and the repository checks. Installed clients follow the pinned `v1` release and require their documented update step; `main` is unreleased. Live model evaluation needs an actual adapter and independent grader: report NOT RUN otherwise.
