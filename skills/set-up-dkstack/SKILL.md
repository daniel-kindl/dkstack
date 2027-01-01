---
name: set-up-dkstack
description: "Use to set up dkstack in a project, to check a setup, or to move a project from dkstack v1 or v2. Finds the project facts and the agent clients, shows each change before it applies it, and proposes only what differs. Changes GitHub labels and settings only on an explicit request. Triggers: set up dkstack, init dkstack, use dkstack here, move from dk-setup, move from dkstack v1."
---

# Set up dkstack

Use this skill to set up dkstack in a project, to check a setup, or to move a project from dkstack `v1` or `v2`. It replaces the `dk-setup` skill of dkstack `v2`.

The skills CLI installed the skills before this skill runs. Do not install them again.

This skill sets up dkstack only. It does not create an application, a CI pipeline, a test setup or other project tooling. It can offer them. See [optional integrations](#optional-integrations).

## Modes

- Guided: ask at each decision.
- Recommended defaults: show all proposed changes in one list. Apply them after one OK. A deletion or a removal still needs an OK that names it.
- Non-interactive: use only when the request gives each input that a decision needs. GitHub settings still need an OK that names them.
- Check: report the state of the setup. Change nothing.

## Rules for each change

- Find the current state first. Compare it with the target. Propose only the differences.
- Show each change before you apply it, for example as a diff. Apply it only after an OK.
- When nothing differs, change nothing. Do not write a backup. A second run on a set-up project makes no edit.
- Before you change a file, make sure that you can restore it. The file must be committed in Git with no local change. If not, copy it to `<file>.dkstack-backup` first.
- If a change fails part of the way, restore the changed files. Then report what failed.
- Keep the owners of the text apart:
  - The project owns its facts and its rules.
  - dkstack owns the Workflow and Hard limits sections that come from the sample.
  - The files of each agent client hold only the line that points to `AGENTS.md`.
- Do not delete or overwrite project text without the owner's OK.
- Do not commit, push, open a pull request, create an issue or change a label or a setting without an explicit OK for that action.

The skill has three parts. Part 1 is the setup. Do parts 2 and 3 only when the owner asks for them.

1. Agent files: `AGENTS.md` and the files of each agent client.
2. Labels on GitHub.
3. Repository settings on GitHub.

## Part 1: agent files

Each step below proposes changes. Apply them as the [rules for each change](#rules-for-each-change) say.

1. Find the current state. Look at the repository root and the CI files:
   - The languages, frameworks, build and test tools, and conventions of the project.
   - `AGENTS.md`, `CLAUDE.md` and other agent files, for example `GEMINI.md`, `.cursor/rules/` or `.github/copilot-instructions.md`.
   - The skills that each agent client has installed. Use the mechanisms of the client, for example its skill list.
2. Find the dkstack version of the setup:
   - `v1`: raw URLs to the dkstack `v1` branch, or copies of the `v1` scripts, for example `check-title.mjs`, `check-links.mjs` or `check-writing.mjs`. CI steps that run these copies, or that clone or download the `v1` branch.
   - `v2`: an `AGENTS.md` that names the `dk-setup` skill, or an installed `dk-setup` skill folder.
   - Current: an `AGENTS.md` with the Workflow and Hard limits sections of [sample-AGENTS.md](references/sample-AGENTS.md), and no other difference.
   - Current with differences: an `AGENTS.md` with dkstack text that does not name `dk-setup`, and that differs from the sample. Examples are a missing section, a local edit or a line that the owner turned down.
   - Project only: an `AGENTS.md` with no dkstack text.
   - None: no `AGENTS.md` and no dkstack text.
3. Propose the changes to `AGENTS.md`:
   - If the file does not exist, propose [sample-AGENTS.md](references/sample-AGENTS.md) as `AGENTS.md`.
   - If the file has no Workflow or Hard limits section, propose to add the missing sections at the top. Keep the project text below them.
   - If the file has the sections, propose only the lines that differ from the sample.
   - Propose to move project text under Project facts only when it is necessary. Ask the owner first.
4. Write the project facts that the other skills need. Find each fact in the code, the CI files and the package files:
   - The commands for tests, coverage, lint and format. When `AGENTS.md` has a `## Verification` section, they belong there. Do not write them twice.
   - The folder for specifications and the folder for ADRs.
   - The docs for users, developers and operators.
   - The default branch and the merge method.
5. Write only facts that you saw in the project. Keep them short. Do not add generic text.
6. Do not invent a fact. If you cannot find a fact, keep a placeholder and ask the owner.
7. If a project rule conflicts with a hard limit, tell the owner. Remove the rule only with the owner's OK.
8. When step 2 found `v1` or `v2`, follow [migration](references/migration.md).
9. Make each agent client read `AGENTS.md`. Propose the clients that step 1 found. Ask the owner to confirm the list:
    - Claude Code: put the line `@AGENTS.md` at the top of `CLAUDE.md`. Create the file if it does not exist.
    - Another client that does not read `AGENTS.md`: add one line that tells the agent to read and follow `AGENTS.md`.
    - A client that reads `AGENTS.md`, for example Codex: no change.
10. If the project has no `SECURITY.md`, offer to write one. It says how to report a vulnerability, for example with private vulnerability reporting.

### Optional integrations

When the project has a UI and no `PRODUCT.md`, you can offer to write one with the design skill. Do not write `DESIGN.md`.

When the project has no tests, no CI or no quality checks, you can tell the owner and offer a tool. Do not install a tool or add a file for it without the owner's OK. Use a stable released version. Use a preview or experimental version only when the owner asks for it.

## Part 2 and part 3: labels and GitHub settings

Do these parts only when the owner asks for them. Then follow [GitHub settings](references/github-settings.md).

## Check the result

1. Compare `AGENTS.md` and each changed agent file with `git diff`. All project text from before is still there.
2. Make sure that each relative link in the changed files resolves.
3. Check each installed dkstack skill: the folder has a `SKILL.md` with a name and a description, and its links resolve.
4. Run the setup steps again in check mode. They propose no change, except the items that the owner turned down. List those items as declined, not as changes.
5. If parts 2 or 3 ran, run the plan again. Each applied item is `ok`.
6. Start a new agent session in the project. Ask it for a fact that only the project `AGENTS.md` has. An example is the folder for ADRs. Tell it to answer from its instructions, not from other files. The answer matches `AGENTS.md`. If you cannot start a session, say that this check did not run.
   - Do not ask about the workflow. The global agent instructions of a user can give the same workflow. Then a correct answer does not prove that the agent reads the project `AGENTS.md`.
   - Do this check for each client from step 9 of part 1.

Report each check that you could not run.

## Finish

Do not commit or open a pull request on your own. With the owner's OK for each action, commit the file changes on a branch with the title `docs: set up dkstack`. Then open a pull request with the `write-pr` skill.

## Report

Tell the owner:

- The project and the agent clients that you found, and the dkstack version of the setup.
- Each file that changed, and each backup file.
- Each item that you skipped, and why.
- Each check that did not run, and each question that is still open.
