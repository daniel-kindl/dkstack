# Migration from dkstack v1 or v2

Read this file only when step 2 of the setup found a `v1` or `v2` setup.

## Move a v1 project

- Remove each raw `v1` URL.
- Keep each project exception that still applies. Ask the owner about each exception that names a removed rule.
- For each script copy and its CI steps, ask the owner to select one option. See [v1 script copies](#v1-script-copies).
- A CI step can clone the `v1` branch to resolve dkstack links. Remove it when no dkstack link is left. Keep the link check.

## Move a v2 project

- Propose to replace each mention of the `dk-setup` skill with the `set-up-dkstack` skill.
- Keep the project facts and the project rules.
- If the `dk-setup` skill folder is installed, tell the owner that v3 does not use it. Remove the folder only with the owner's OK.

## v1 script copies

A `v1` project can have copies of the dkstack scripts, and CI steps that run them. The skills do not ship a replacement for these checks.

For each copy, the owner selects one option:

- Keep it as a project script. The project owns the copy, and dkstack does not update it.
- Replace it with a check of the project or of another tool, for example a link checker.
- Remove it and its CI steps.

Removing a copy removes a quality gate. Tell the owner which check stops. Remove a copy only with the owner's OK that names it.
