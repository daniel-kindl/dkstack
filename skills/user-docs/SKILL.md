---
name: user-docs
description: "Create, update or verify project README, onboarding, usage guides, tutorials and troubleshooting for end users. Invoke explicitly or automatically when a change affects user-facing behavior, installation, prerequisites, examples or documentation."
---

# user-docs

Use [project documentation rules](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/documentation/index.md) and [writing-check](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/writing-check/SKILL.md).

## Workflow

1. Identify intended users, supported product version and the first meaningful result.
2. Locate authoritative behavior in code, tests, release metadata and existing documents. Do not copy implementation details.
3. Ensure a project README explains its name, purpose, problem, getting started and basic usage. Link to longer pages only as needed.
4. State applicable prerequisites, compatibility, limitations, expected outcomes and the support route. GitHub Issues is sufficient when used for support.
5. Include Shields.io badges for license, latest release, CI, platforms and packages only where each is applicable and verifiable. Use dynamic sources where available.
6. Reuse existing logos and branding. Add real screenshots, terminal output or demonstrations only when they help readers.
7. For extended docs, select only useful tutorials, how-to guides, reference or explanation. [Diátaxis](https://diataxis.fr/) is optional.
8. Verify the first-success path by running applicable instructions and checking observable results. Verify links, images, accessibility and version alignment.
9. Record command results, checked links, current version and any NOT RUN checks. Fix discrepancies before claiming completion.
10. Submit documentation with its related change for independent review and explicit owner approval. Do not self-approve.

## Subagents

Do not start subagents for this skill. Reason: one author owns each documentation change. Independent review remains separate.
See the [subagent guide](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/workflow/subagents.md).

## Completion

A new intended user can understand the project and reach a meaningful first result without undocumented help. Use descriptive links, headings and image alt text. Visuals cannot replace essential instructions.

Keep maintenance in the same change that alters user behavior. Refer to existing authoritative pages rather than duplicating content.
