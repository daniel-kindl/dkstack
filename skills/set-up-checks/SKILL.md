---
name: set-up-checks
description: "Use when an agent cannot easily run, test or diagnose a project, when its tests or checks are slow or flaky, or when the person asks how agents verify changes there."
---

# Set up checks

You own the way to run and check a project. Make a check cheaper than a guess. The result must work for a person who does not have dkstack.

The default is to report the state and the gaps. Change files only when the person asks for better checks. Then change only scripts, test helpers, fixtures, tests and the `## Verification` section of `AGENTS.md`.

- A product defect that you find is a finding. Report it. Do not fix product code.
- Never skip, disable or weaken a check or an expectation of the oracle, also not to make the checks faster.
- A new dependency, a CI change or a change of a code host setting needs an explicit OK that names it. So does a commit, a push or a pull request.

## Find the gaps

Use the commands, the tools and the conventions of the repository. Run each command that you find, and record its time and its result. Do not run a command that deploys, deletes data or needs a credential that you do not have. Write it as NOT RUN.

Each line below has a command that ran in this session, or it is a gap:

- Run: start in isolation, wait for the ready signal, stop and clean up.
- Use: drive one real feature through its entry point and show the result.
- Check: a fast check in seconds, a focused check of one behavior, and the full gate.
- Reproduce: one command replays a failure, with its seed or its input.
- Diagnose: a failure says what failed, the expected and the observed result, and where. The full log goes to a file.
- Oracle: the paths whose existing expectations implementers do not change.

## Close the largest

Rank the gaps by the time that they save the next agent, divided by the cost. When no check proves the core behaviors through the real entry point, that is the largest gap. Close only the gaps with a clear gain.

Prefer the smallest fix. First a line in the map, then a flag on an existing command, a short script, or a test through the real entry point. Do not add a framework, a second test runner or a copy of a check. Read [verification](references/verification.md) when you select a technique, make a UI driver or name the oracle.

When nothing has a clear gain, change nothing. A second run on a good setup changes nothing.

## Prove each command

1. Run each new or changed command. Clean up each process and each file that you started.
2. Break the behavior on purpose in a temporary copy. See the check fail fast, not hang.
3. Record only commands that you saw work in this session.

## The map

Write the result in the `## Verification` section of `AGENTS.md`. Leave out a line that does not apply. Replace a stale command, and write each command once.

```markdown
## Verification

- Run: `<command>`. Settings: `<the variables or flags that set the port and the data location>`. Ready when `<signal>`. Stop: `<command>`.
- Exercise: `<command>`
- Fast check: `<command>` (about <n> s)
- Focused check: `<command with a path or a name>`
- Full check: `<command>` (about <n> s). Run it before each handoff.
- Reproduce: `<command with the seed or the input>`
- Diagnose: `<where the logs and the artifacts are>`
- Oracle: `<paths>`. Add new checks freely. Do not change or remove an existing expectation, skip or runner setting without the owner's decision.
```

## Report

One state, then the files that you changed, each product defect and each NOT RUN item with its reason:

- SUFFICIENT: no change was necessary.
- IMPROVED: the changes, each with the command that proves it and its time.
- GAPS: each gap that stays, with the reason and the smallest next step.

No question stays open. A gap that needs an OK names the exact change and your recommendation.
