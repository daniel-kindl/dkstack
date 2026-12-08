---
name: dk-docs
description: "Use when a change can affect users, developers or operators, or when asked to create, update, review or assess a README, guide, API reference, CONTRIBUTING file, migration note or operations runbook. Assesses the documentation impact for each audience and updates the affected docs to match verified behavior. Triggers: docs, document this, update the README."
---

# Docs

Assess the documentation impact of a change for each audience.

This skill works alone. Use it at any time: before the work, after the work or in a review.

## Modes

- Create or update: write the docs that a change needs.
- Review or assess: report the problems of the docs. Do not change files unless the person asks for it.

Change only the documentation in the scope of the task. Do not change code, configuration or a project policy to make the docs true. Report the difference.

## Audiences

- Users: purpose, installation, first use, workflows and known limits. See [users](references/users.md).
- Developers: local setup, architecture, development, checks and contribution. See [developers](references/developers.md).
- Operators: deployment, production configuration, monitoring, maintenance and recovery. This audience applies only to deployable or operated systems. See [operators](references/operators.md).

Check each audience separately. Compare the change with the current README, guides, commands, examples, diagrams and references. When an audience is affected, follow its workflow. Update and verify affected pages in the same change. A change can affect several audiences.

When an audience is not affected, record a short reason. A change that does not edit documentation still requires this assessment.

## Shared rules

- Describe only verified behavior. Use the code, the tests, the approved specifications and the decisions as the source. Do not invent a feature.
- Mark a proposed or unimplemented feature as such. Do not describe it as available.
- Keep one authoritative source for each fact. Prefer links, source declarations and generated references over copied implementation details.
- Change only the pages that the change affects. Do not rewrite unrelated pages.
- Use the `dk-plain` skill. Do not duplicate its checks.
- Use an appropriate README as the project entry point. Keep extended pages conditional on reader needs.
- Verify commands, APIs, configuration, paths, versions, links, examples and claims against the actual supported version. Keep evidence of applicable execution and expected outcomes.
- Use short, real examples. Run an executable example when it is practical. Do not call an example verified if it did not run.
- For an API, document the inputs, the outputs, the errors, the invariants, the compatibility and the limits of use. Leave out internals that the reader does not need.
- Explain the compatibility and migration changes that matter. Remove directions for old versions that are no longer true.
- Do not show secrets, private data or sensitive operations. Give a dangerous example only when the reader needs it, and add a warning.
- Run the checks that apply to the docs: Markdown and link checks, the docs build and the example tests. Do not run unrelated suites.
- Label checks that did not run as NOT RUN. Do not claim a path works without evidence.
- Keep documentation in the same review as the change it explains.

## Impact record

Record this where the work is tracked, for example in the plan or a local file. Write it to a pull request or an issue only with an explicit OK to write there:

- Users: affected, workflow used, changed paths and verification. Otherwise reason for no impact.
- Developers: affected, workflow used, changed paths and verification. Otherwise reason for no impact.
- Operators: applicable or not applicable. If applicable, record impact and the same evidence or reason.

Do not force a documentation edit when no audience is affected.

## Subagents

Usually do not start subagents for this skill. Reason: one author owns each documentation change. Independent review stays separate.

For a difficult API, architecture or operations topic, you can start one subagent to investigate it. Give it the question, the paths to read and this line: "Report to me only. Do not change files, post, approve or merge." Start it with tier medium, effort high. The `dk-delegate` skill maps each tier to a model. Check each fact of its report at its source before you write it in the docs.

If you cannot start subagents, investigate the topic yourself.

## Report

Keep the report short: the pages that changed, the verification that ran, each check that did not run, and the gaps and limits that stay.
