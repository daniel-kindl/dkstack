# Review the standards

Step 5 of the [dk-review steps](../SKILL.md). Use it alone, or as part of a full review. Rate each finding with the [severity table](../SKILL.md#severity). Write each finding in the [finding format](../SKILL.md#output).

## Sources

Find the standards:

- The project's `AGENTS.md`, `CONTRIBUTING.md`, coding standards and ADRs.
- The checklist and the smell list on this page.

A documented project rule wins over this page. Skip what an automated check in the project already enforces.

## Checklist

Check each file against this list. Name the rule in each finding.

- Safety: no change breaks a hard limit in the project's `AGENTS.md`. A path that lets an agent start a production deploy or a project's release workflow, or release without the owner's OK, is P0.
- Correctness: logic, edge cases, empty and null input, error paths and resource cleanup. Each resource that the code opens is closed on every path, including the error path.
- Security: input validation, secrets, injection, permissions, and CI triggers and tokens. A CI workflow gets the smallest permissions that it needs. A workflow that runs untrusted code gets no secret.
- Dependencies: each new dependency has a reason, a pinned version and a lockfile change. Each third-party CI step is pinned to a full commit SHA. Run the project's dependency audit if you can.
- Naming: each changed name says what the thing does or holds, with the terms of the domain. Do not repeat a naming form check that the project's automated checks reliably enforce.
- Domain language: names in code, tests and docs use the terms of the project glossary, for example `CONTEXT.md`, if it exists. A name that uses a word that the glossary says to avoid is P3. A name that gives a glossary term a different meaning is P2. A changed meaning with no change to the glossary is P2.
- Quality gates: no check is disabled, skipped or lowered. A warning suppression has the smallest scope, names one rule and states why the cause cannot be fixed.
- Logging: check the changed events and the `Observability:` line against [logging](logging.md). A secret or personal data in a log is P0. A missing or wrong `Observability:` line in the pull request body is P2. A [pull request from a bot](review-and-merge.md#pull-requests-from-bots) needs no `Observability:` line. A duplicate terminal Error is P2. A missing event is P2 only when you name the diagnostic gap. A wrong level is P3.
- Architecture: the change follows the Accepted ADRs. Code that contradicts one is P1 under the [ADR findings](../SKILL.md#adr-findings) rule. Prefer the smallest design that works.
- Sustainability: follow [stewardship](stewardship.md) when the change matches a signal on that page. An unrelated refactor is work the specification did not ask for. Do not require a stewardship report for ordinary work.
- Performance: hot paths, allocations, repeated queries and blocking I/O on the UI thread.
- Rendered UI: check the result of [visual verification](visual-verification.md). A failed WCAG 2.2 A or AA criterion on a changed surface is P1. A missing state that the specification requires is P1. A missing or wrong `Visual verification:` line in the pull request body is P2. An inconsistency with the project's design system is P2. A visual preference is P3.
- Docs: the README, user docs, ADRs and `CHANGELOG.md` match the change. See the `dk-docs` skill.
- Writing: all text follows the writing rules of the `dk-plain` skill. When the project requires ASD-STE100, it also follows the strict profile.
- Version: the version change matches semantic versioning. A breaking change needs a major version.

### Code smells

Use this list even if the project documents no rules. A documented rule wins over this list. If a project rule allows a pattern, do not report it as a smell.

A smell is a judgement, not a hard violation. Write it as "possible feature envy". A smell is P3 by default. Make it P2 only when you name what goes wrong, where and how likely it is. Make it P1 if it causes wrong behavior now.

| Smell | Fix | Principle |
| --- | --- | --- |
| Mysterious name: a name does not say what the thing does or holds | Rename it. If no clear name fits, the design is not clear | naming, domain languages |
| Duplicated code: the same logic is in more than one place | Move the logic to one function and use it in each place | DRY |
| Feature envy: a function uses the data of another object more than its own | Move the function to the data it uses | decoupling |
| Data clumps: the same fields or parameters always go together | Make one type for the group and pass it | domain languages, DRY |
| Primitive obsession: a string or number stands for a domain concept | Make a small type for the concept | domain languages, design by contract |
| Repeated switches: the same switch or if chain on the same type is in more than one place | Use polymorphism, or one shared map | SOLID (open-closed) |
| Shotgun surgery: one logical change needs edits in many files | Put the parts that change together in one module | orthogonality |
| Divergent change: one module changes for unrelated reasons | Split it, so that each module has one reason to change | SOLID (single responsibility), separation of concerns |
| Speculative generality, or dead code: code, parameters or hooks with no current use | Delete it. Add it again when a real need exists | YAGNI |
| Message chains: a caller walks through many objects, for example `a.b().c().d()` | Ask the first object for the result | decoupling |
| Middle man: a class or function only passes calls on, and it is not a deliberate boundary | Remove it and call the target directly. Keep it if it isolates a dependency or a module boundary | KISS, decoupling |
| Refused bequest: a subtype ignores or overrides most of what it inherits | Use composition, not inheritance | SOLID (Liskov substitution) |
| Long function or deep nesting | Split it into small functions with clear names | complexity, KISS, separation of concerns |
| Magic value: a literal with no name | Use a named constant. If the value depends on the environment, make it configuration | literal values, DRY, configuration |
| Type escape: `any`, `dynamic`, a cast that no check proves, or a comment that turns off the type check | Use the real type. For an unknown value, use the safe top type and check it at the boundary | types |
| Boolean flags that together encode a state | Model the states and transitions | state machines |
| Shared mutable state with no owner, atomic operation or lock. This is P1 by default | Give the state one owner, or guard it | concurrency |
| Configuration read in many places, or environment values in code | Read configuration in one place and pass it in | configuration, reversibility |
| An error is ignored, or bad input is accepted and fails later | Fail at once, at the boundary | fail fast, design by contract |
| Calls that must run in a hidden order | Make the order explicit, or remove it | temporal coupling |
| Signal comment: a comment explains a workaround in the project's own code, or guards a constraint, for example "do not remove" | Fix the cause, or encode the constraint as a type, a check, a test or a lint rule. Then delete the comment. If the cause is out of scope, link an issue in the comment | comments |

## Subagents

Do not start subagents for this step. Reason: the dk-review steps run it in its own subagent.

## Credit

The smell list comes from the [code-review skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) by Matt Pocock (MIT). The smells come from Martin Fowler, Refactoring, chapter 3.
