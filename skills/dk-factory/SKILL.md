---
name: dk-factory
description: "Use when an agent cannot easily run, exercise, verify, reproduce or diagnose the software in a repository, or when asked to set up, check or improve how agents verify changes: run and stop commands, end-to-end or UI drivers, fixtures and seeds, fast feedback, slow or flaky checks, failure output, protected acceptance tests. Finds what exists first, adds only the smallest missing capability, proves each command by running it, and changes nothing when the setup is sufficient. Not for the performance of the product: use dk-optimize. Triggers: set up verification, make this repo agent ready, how do agents test this, faster feedback loop."
---

# Verification environment

Make verification cheaper than guessing. The repository is the source of truth. Use its commands, tools and conventions. The result must work for a person who does not have dkstack.

Read [verification](references/verification.md) when you select a technique, make a UI driver or name the oracle.

## Mode

- Check only is the default: report the state and the gaps. Do not change files.
- Change files only when the person asks to set up or improve verification. Then change only verification files: the `## Verification` section of `AGENTS.md`, scripts, test helpers, fixtures and tests.
- A product defect that you find is a finding. Report it. Do not fix product code.
- Never skip, disable or weaken an existing check or an expectation of the oracle, also not to make the checks faster.
- A new dependency, a CI change or a change of a code host setting needs an OK that names it. Do not commit, push or open a pull request without an explicit OK.

## Find what exists

Read before you add. Run each command that you find, and record its time and its result. A documented command that fails is a gap.

1. Build, start, stop and reset. The signal that the software is ready to use, not only a process that answers.
2. The test, type, lint and format commands, their time, and the CI gate.
3. How to exercise real features: the CLI, the HTTP API, a UI driver, seed data and fixtures.
4. Logs, traces and artifacts, and how a failure is reproduced.
5. The oracle: the acceptance tests, the expected outputs and the files that select or run the checks.

## Find the gaps

Each line below has a command that ran in this session, or it is a gap:

- Run: start in isolation. Wait for the ready signal. Stop and clean up. The caller sets the port and the data location. Do not fix them inside a documented command.
- Exercise: drive one real feature through its entry point and show the observed result.
- Fast check: seconds. Focused check: one behavior or one path. Full check: the gate.
- Reproduce: one command replays a failure, with its seed or its input.
- Diagnose: a failure gives what failed, the expected and observed result, the location and the reproduction. The full log goes to a file.
- Oracle: the paths whose existing expectations implementers do not change.

Rank the gaps by the time that they save the next agent, divided by the cost. Close only the gaps with a clear gain. When no check proves the core behaviors through the real entry point, that is the largest gap. The check covers each behavior that the person names. Prefer the smallest fix. In order: a line in the map, a flag on an existing command, a short script, a test through the real entry point. Do not add a framework, a second test runner or a new folder layout. Do not duplicate a check that exists.

## Prove

1. Run each new or changed command. Clean up each process and each temporary file that you started.
2. Show that each new check can fail. Break the behavior on purpose in a temporary copy, see the failure and its output, then remove the copy.
3. A broken behavior must give a fast failure, not a hang. Give each wait a time limit.
4. Record only commands that you saw work in this session.

## The map

Write the result in a `## Verification` section of `AGENTS.md`. One line for each item, with the command and its time:

```markdown
## Verification

- Run: `<command>`. Ready when `<signal>`. Stop: `<command>`.
- Exercise: `<command>`
- Fast check: `<command>` (about <n> s)
- Focused check: `<command with a path or a name>`
- Full check: `<command>` (about <n> s). Run it before each handoff.
- Reproduce: `<command with the seed or the input>`
- Diagnose: `<where the logs and the artifacts are>`
- Oracle: `<paths>`. Add new checks freely. Do not change or remove an existing expectation, skip or runner setting without the owner's decision.
```

Leave out a line that does not apply. If the section exists, change only the lines that differ. Replace a stale command, do not add a second one. Move a verification command from another part of `AGENTS.md` into the map, so that each command is written once.

## Converge

A second run on a repository with a correct map and no gap with a clear gain changes nothing. When verification was hard or missed a defect, name the cheapest permanent guard first. Examples are a type, an API change, a compiler or lint rule, a test, a log line and a map line.

## Report

One state:

- SUFFICIENT: no change was necessary.
- IMPROVED: the changes, each with the command that proves it and its time.
- GAPS: each gap that stays, with the reason and the smallest next step.

Then the files and lines that you added, each product defect that you found, and each NOT RUN item with its reason.
