---
name: set-up-dkstack
description: "Use when the person asks to set up dkstack in a project, to check that setup, or to move it to a new version."
---

# Set up dkstack

You make each agent in the project read the same `AGENTS.md`, with the facts of the project and the hard limits. The skills are installed already. Do not install them again, and do not set up an application, CI or tests.

When the person asks only for a check, report the state and change nothing.

## Look first

1. Read the root, the package files and the CI files for the facts that the other skills need. These are the languages, the commands for tests, lint and format, the default branch and the merge method. They are also the folders for docs, specifications and ADRs.
2. Find the agent files, for example `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursor/rules/` or `.github/copilot-instructions.md`, and the clients that are in use.
3. Find the state of the setup:
   - None: no dkstack text.
   - Old: a raw URL or a script copy of dkstack `v1`, the `dk-setup` skill, or a skill name from before the rename, for example `dk-build`. Follow [migration](references/migration.md).
   - Current: the Workflow and Hard limits sections of [sample-AGENTS.md](references/sample-AGENTS.md). Note each difference, and each line that the person turned down before.

Write only facts that you saw. What you cannot find is a question for the list.

## Show one list

Show every change as one list with its diff, and get one OK for it. Propose only what differs:

- `AGENTS.md`: the sample when there is no file. Otherwise the missing sections at the top, with the project text below them.
- The project facts. The commands belong in the `## Verification` section when it exists.
- Each client: the line `@AGENTS.md` at the top of `CLAUDE.md`. For another client that does not read `AGENTS.md`, one line that sends it there.
- `SECURITY.md`, when there is none.

Put the questions that the project cannot answer in the same list, each with your recommendation. A deletion, or a project rule that breaks a hard limit, needs an OK that names it.

When nothing differs, change nothing and say so.

## Apply it

- Before you change a file, it must be committed in Git with no local change. Otherwise copy it to `<file>.dkstack-backup`.
- The project owns its facts and rules. dkstack owns the Workflow and Hard limits sections. Never delete or overwrite project text without an OK that names it.
- When a change fails halfway, restore the files and say what failed.
- A commit, a push, a pull request or an issue needs its own OK. With it, use a branch and the title `docs: set up dkstack`.

Change labels and GitHub settings only when the person asks for them. Then follow [GitHub settings](references/github-settings.md).

## Prove it

1. Read `git diff`. All project text from before is still there, and each link works.
2. Check that each skill that `AGENTS.md` names is installed.
3. Run the setup again. It finds nothing to change, except what the person turned down.
4. Start a new session of each client in the project. Ask for a fact that only its `AGENTS.md` has, for example the folder for ADRs. Tell it to answer from its instructions, not from other files. Do not ask about the workflow, because global rules can give the same answer.

## Report

The project, the clients and the state that you found. Each changed file and each backup. What you skipped or the person turned down. Each check that did not run, with the step that closes it.

No question stays open. An answer that did not come stays a marked placeholder in `AGENTS.md`, and you name it with your recommendation.
