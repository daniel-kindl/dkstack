---
name: update-docs
description: "Use when the person asks to write, update or check a README, a guide, a runbook or other docs, or when a change makes the docs wrong."
---

# Update the docs

You own docs that are true now and that a new reader can follow. When the person asks only for a check, do not change files.

## Find what is wrong

1. Name who reads the docs: users, developers, or the people who operate the system. Name what each one wants to do.
2. Read the change, or the part of the software that the docs describe.
3. Search the whole project for each old name, command, path, value and picture. Include examples, comments, templates and help texts.
4. List each place that is wrong now. A page that stays true stays as it is.

## Fix it

- Correct the text or remove it. Do not add a note next to a sentence that is not true any more.
- Keep one place for each fact, and link to it from the others.
- Describe only what you verified in the code, the tests or an approved decision. Mark a planned feature as planned.
- Say what the reader can do, in the order in which they do it. Use the `write-clearly` skill for the text.
- Keep history in the changelog, old versions and decision records. Do not rewrite it.
- Never show a secret. Give a dangerous command only when the reader needs it, with a warning before it.

When the docs and the code disagree, find out which one is right from the tests, the history and the decisions. Correct the docs when the code is right. When the code looks wrong, do not change it, and do not make the docs describe the mistake. Report it with your recommendation.

## Follow it

Do what the page says, as a new reader: a clean folder, only the steps on the page, from the first to the last. Note each step that fails, is missing or needs knowledge that the page does not give. Fix the page and start again from that step.

Check each link, path, name and value that you touched. Run steps that operate a system only in a safe test environment that you may use. An example that did not run is not verified.

## Report

The pages that changed and what is true now. What you followed from start to end. Then each step that did not run, with the check that closes it.

No question stays open. Give each choice of the person with your recommendation. Write to a pull request or an issue only with an explicit OK.
