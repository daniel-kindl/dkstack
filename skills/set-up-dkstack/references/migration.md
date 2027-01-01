# Migration from an old dkstack

Read this file only when the setup found `v1`, `v2` or a skill name from before the rename.

## Move the old skill names

The old names have no alias, so an agent that reads one finds no skill. Search `AGENTS.md`, each other agent file, the docs, the templates and the CI files for each old name. Propose to replace each one:

| Old name | New name |
| --- | --- |
| `dk-grill` | `clarify-idea` |
| `dk-spec` | `write-spec` |
| `dk-plan` | `plan-slices` |
| `dk-architect` | `choose-architecture` |
| `dk-audit` | `audit-codebase` |
| `dk-build` | `build-change` |
| `dk-debug` | `debug-failure` |
| `dk-simplify` | `simplify-code` |
| `dk-optimize` | `optimize-performance` |
| `dk-harden` | `fix-risks` |
| `dk-factory` | `set-up-checks` |
| `dk-design` | `design-ui` |
| `dk-critique` | `review-ui` |
| `dk-review` | `review-change` |
| `dk-docs` | `update-docs` |
| `dk-write`, `dk-plain` | `write-clearly` |
| `dk-pr` | `write-pr` |
| `dk` | `pick-skill` |
| `dk-deliver` | `deliver-change` |
| `dk-delegate` | `delegate-work` |
| `dk-init`, `dk-setup` | `set-up-dkstack` |
| `dk-learn` | `teach-me` |

- Replace only the name of the skill. A request such as "dk fix this" still works.
- Keep the old name in a changelog, a decision record and other history.
- When the folder of an old skill is still installed, propose its removal. Remove it only with an OK that names it. First check that the folder has no change of the person.

## Move a v1 project

- Remove each raw `v1` URL.
- Keep each project exception that still applies. Ask the owner about each exception that names a removed rule.
- For each script copy and its CI steps, ask the owner to select one option. See [v1 script copies](#v1-script-copies).
- A CI step can clone the `v1` branch to resolve dkstack links. Remove it when no dkstack link is left. Keep the link check.

## Move a v2 project

- Propose to replace each mention of the `dk-setup` skill with the `set-up-dkstack` skill.
- Keep the project facts and the project rules.
- If the `dk-setup` skill folder is installed, tell the owner that dkstack does not use it any more. Remove the folder only with the owner's OK.

## v1 script copies

A `v1` project can have copies of the dkstack scripts, and CI steps that run them. The skills do not ship a replacement for these checks.

For each copy, the owner selects one option:

- Keep it as a project script. The project owns the copy, and dkstack does not update it.
- Replace it with a check of the project or of another tool, for example a link checker.
- Remove it and its CI steps.

Removing a copy removes a quality gate. Tell the owner which check stops. Remove a copy only with the owner's OK that names it.
