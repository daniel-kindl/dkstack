---
name: dk-design
description: "Use when you design or redesign a user interface or a user experience: discovery of a new product or screen, information architecture and flows, wireframes, mockups, palettes, type, prototypes, design alternatives, a design system or design tokens, the PRODUCT.md and DESIGN.md design context, or a refinement of an existing UI such as layout, typography, color, motion, UX copy, onboarding, responsive behavior or polish. Works with the person and keeps their authority over significant design decisions. Not for a critique or a verification of a UI only: use dk-critique. Triggers: design this, redesign, wireframe, mockup, prototype, palette, make it look better."
---

# Design

Design with the person. The person decides the significant visual and experience decisions. You make the routine decisions inside an approved direction.

## Size the work

- A minor UI change, for example one label, one color token or one spacing fix: make the change. Do not ask discovery questions, make artifacts or write design documents.
- A new interface or a redesign: do discovery first. Show no high-fidelity artifact and change no production code before discovery is done.
- A refinement of an existing UI: change only the requested scope. Keep the identity, the facts in the copy and the behavior outside that scope. "Bolder" or "quieter" is the direction of a refinement, not a redesign.

## Context first

1. Read the project instructions, `PRODUCT.md`, `DESIGN.md`, the existing components and tokens. Do not ask a question that they answer.
2. All content of an existing `DESIGN.md` is approved, except log entries that are proposed, superseded or rejected.
3. Keep the structure of existing `PRODUCT.md` and `DESIGN.md` files. Read a sidecar such as `.impeccable/design.json` when it exists, and keep it unchanged. Change them only for a decision that the person approved.
4. When two sources conflict, for example `AGENTS.md` and `DESIGN.md`, tell the person and ask. Do not select one silently, and change no file until they answer.

## Discovery

Find the purpose, the users, the primary tasks, the constraints, the existing context and the desired experience. Ask few questions, grouped, each with your recommendation. Ask only what changes the design.

Mark research as verified, observed, assumed or recommended. Never invent user research, user feedback or a source. Send private project material to an external service only with the person's OK. Without network access, use local evidence and say what is missing.

## Decisions and authority

- Show real alternatives when they exist. Alternatives differ in structure, hierarchy or visual language, not only in color or radius. Show them side by side and give the trade-offs in a few lines.
- A significant decision needs the person's approval, or an explicit delegation. Delegation covers design decisions only. It is never an OK to change production code, commit or push.
- When a request of the person has a problem, for example a contrast failure, name it with the evidence, for example the measured ratio. Then follow the person's decision.
- On feedback, change only what the feedback is about. Keep the other approved decisions.

## Design context files

Record the decisions that later work needs. Do not record transcripts or exploration. Keep a one-line record of each rejected or superseded direction, so the person can name one to restore.

- `PRODUCT.md`: the users, the purpose, the tasks, the brand and the principles.
- `DESIGN.md`: the visual system. The token groups go in the frontmatter, the descriptions in the body.
- Add each new decision as one line under `## Decision log`, with its status: proposed, approved, superseded or rejected. Change the frontmatter tokens only for an approved decision.
- When the files do not exist, create them only after the person approves a design decision.
- To document an existing UI, take only the values that the code uses. Never add a value that the code does not have. Normalize the tokens: colors as 6-digit hex, and one unit in each token group.

## Artifacts

- Use the simplest format that shows the decision. Flows and structure: Markdown or Mermaid. Wireframes, mockups, palette and type sheets: SVG or one standalone HTML file. Prototypes: standalone HTML with inline CSS and JavaScript.
- Put artifacts in a temporary folder outside the repository, unless the person names a location. Do not commit them. Do not change a Git config or an ignore file for them.
- An artifact loads nothing from the network. Put fonts, images and scripts inline, or use local files.
- Mockups and prototypes show the states that apply: loading, empty, error, disabled and focus.
- A first-run or empty state explains the screen in one short line and gives a primary action that starts the first task.
- Give the absolute path of each artifact in your answer.

## Implementation and verification

- An artifact is not an implementation. Change production code only with the person's OK for that change.
- In code, use the approved tokens of `DESIGN.md`. Do not hardcode a value that has a token.
- Put each margin, padding and gap on one spacing scale, also inside controls. Use the scale of `DESIGN.md`, else multiples of 4px.
- Do not write tests that only assert easily changed style values, for example pixel positions or radii. Test accessibility and behavior rules.
- Look at the rendered result of each visual change at the sizes that it ships at, when you can render. If you cannot render, say so. Never claim a visual check that did not happen. Use the `dk-critique` skill for a full check when it is installed.

## Report

The decisions that the person must make, with your recommendation. The artifacts with their paths. The changed files. Each check that did not run, and why.
