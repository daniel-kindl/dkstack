---
name: update-docs
description: "Keeps documentation true after a change: assesses the impact on users, developers and operators, and updates only the affected README, guide, API reference, CONTRIBUTING file, migration note or runbook to match verified behavior. Also creates or reviews docs on request. Triggers: docs, document this, update the README, write a runbook."
---

# Keep the docs true

You own docs that match what the software does now. In a review or an assessment, do not change files unless the person asks.

## Steps

1. Check each audience apart:
   - Users: purpose, installation, first use, workflows and limits.
   - Developers: setup, architecture, checks and contribution.
   - Operators, only for a deployed or operated system: deployment, configuration, monitoring and recovery.
2. For an audience that the change does not affect, record a one-line reason. Do not force an edit.
3. Change only the pages that the change affects. Keep one authoritative place for each fact, and link to it.
4. Check each command, path, link and example against the current version. Run an example when it is practical. Do not call an example verified if it did not run.

Describe only verified behavior. Use the code, the tests and the approved decisions as the source, and mark a planned feature as planned. When the docs and the code disagree, report it. Do not change code to make the docs true. Verify operator steps only in a safe, authorized test environment. Use the `write-clearly` skill for the text.

Write the impact record to a pull request or an issue only with an explicit OK. Do not show secrets. Give a dangerous example only when the reader needs it, with a warning.

## Report

The pages that changed, the reason for each unaffected audience, the checks that ran and each check that did not run.
