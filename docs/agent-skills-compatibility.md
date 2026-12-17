# Agent Skills interoperability

dkstack follows the [Agent Skills specification](https://agentskills.io/specification).

## Validation layers

1. **Core specification:** run the reference validator against normalized skill metadata.
2. **dkstack policy:** `npm run check:skills` checks directory layout and invocation hints.

The source `SKILL.md` files include Claude-specific keys.
The reference format permits only its listed core fields.
`scripts/check-agent-skills-ref.py` removes only those known client keys in a temporary copy.
It then runs the upstream reference validator against every copy.
The source files stay unchanged.
This checks core format compatibility, not strict validation of the unmodified files.

### Reference validator setup

The Python reference library is a demonstration tool, not a production dependency.
Install it from the official repository at a pinned commit.
The CI uses commit `83021e2be457a9b6679148719c1f6074f0ad975e`.
It does not use the unrelated PyPI package named `skills-ref`.

Run the reference check with `npm run validate:skills-ref`.
It runs the Python adapter tests, then `scripts/check-agent-skills-ref.py`.
It needs Python 3 and the pinned skills-ref.
Without skills-ref, it prints NOT RUN and exits with code 2.
`npm run check` does not run it.

The `validate` workflow makes an isolated Python virtual environment.
It installs the packages in `.github/skills-ref-requirements.txt`, with exact versions and hashes.
Then it installs skills-ref at the pinned commit and runs `npm run validate:skills-ref`.

## Client compatibility

A skill can have two invocation keys in its frontmatter. They are client hints:

- `disable-model-invocation: true`: only a person starts the skill. The skill then also needs `agents/openai.yaml` with `allow_implicit_invocation: false` under `policy:`, for Codex.
- `user-invocable: false`: only an agent loads the skill. No dkstack skill uses this key now.

`dk-learn` is the only user-only skill. On 2026-12-16, Claude Code, Codex, Antigravity and opencode loaded it from a project and did not show it to the model. Grok documents the key, but that test did not load project skills in Grok. In a client that ignores the key, the description is the only guard.

Never rely on these hints for authorization or security.
Each skill description must permit independent discovery.

## Installation

The skills CLI copies each skill folder into the skill location of each agent.
Each skill folder is complete, so an installed skill needs no network access.
See [README.md](../README.md#install) for the commands.

## Sources

- https://agentskills.io/specification
- https://agentskills.io/skill-creation/best-practices
- https://agentskills.io/skill-creation/optimizing-descriptions
- https://agentskills.io/client-implementation/adding-skills-support
