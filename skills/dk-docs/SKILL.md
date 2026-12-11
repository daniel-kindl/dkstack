---
name: dk-docs
description: "Use when a change can affect users, developers or operators, or when asked to create, update, review or assess a README, guide, API reference, CONTRIBUTING file, migration note or operations runbook. Assesses the documentation impact for each audience and updates the affected docs to match verified behavior. Triggers: docs, document this, update the README."
---

# Docs

Assess the documentation impact of a change for each audience, and update the docs in scope. In a review or assessment, do not change files unless the person asks.

## Audiences

Check each audience separately:

- Users: purpose, installation, first use, workflows and limits.
- Developers: setup, architecture, checks and contribution.
- Operators: deployment, configuration, monitoring and recovery. Only for a deployed or operated system.

When an audience is not affected, record a one-line reason. Do not force an edit.

## Rules

- Describe only verified behavior. Use the code, the tests and the approved decisions as the source. Mark a planned feature as planned.
- Keep one authoritative source for each fact. Link to it. Do not copy it.
- Change only the pages that the change affects.
- Check commands, paths, links and examples against the current version. Run an example when it is practical. Do not call an example verified if it did not run.
- Do not change code to make the docs true. Report the difference.
- Verify operator steps only in a safe, authorized test environment. Never test a destructive recovery in production.
- Write the impact record to a pull request or an issue only with an explicit OK.
- Give a dangerous example only when the reader needs it, and add a warning.
- Do not show secrets. Use the `dk-plain` skill for the text.

## Report

The pages that changed, the reason for each unaffected audience, the checks that ran and each check that did not run.
