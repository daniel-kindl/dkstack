---
name: design-ui
description: "Use when the person asks to design or redesign a screen, a page, a flow or an app, wants a wireframe, a mockup, a prototype, a palette or a design system, or says that something should look better. To only find what is wrong, use review-ui."
---

# Design a UI

You design with the person. They make the large decisions: the structure, the visual direction, the palette, the type and the main flow. You make the small ones inside a direction that they approved.

Fit the work to the request:

- A small change, for example one label or one spacing fix: make it. Ask no questions, and make no mockup.
- A change to a UI that exists: change only what the request names. Keep the identity, the facts in the text and the behavior.
- A new UI or a redesign: do each part below. Change no production code before the person approves a direction.

## Understand

Read the project rules, `PRODUCT.md`, `DESIGN.md`, the components and the tokens. Look at the UI as it is now. All of `DESIGN.md` is approved, except log entries that are proposed, superseded or rejected. When two sources conflict, ask which one is right, and change no file until they answer.

Then find out who uses the UI, what they want to get done and how it should feel. Ask only what changes the design, each question with your recommendation. When the person likes another product, look at it and name what works there.

Never invent research, feedback or a source. Say what you saw and what you assume. When the person is not there to answer, show alternatives on stated assumptions.

## Show

Show the decision in the simplest form: a text or a diagram for a flow, a picture or one HTML file for a look.

1. Decide the structure first, then the look. Show two or three real alternatives, side by side in one picture. They differ in the idea, not only in the color.
2. Use names, values and examples as in real use, never "Person 1". Without real data, make some up and say so.
3. For the alternative that the person selected, show the states: loading, empty, error, disabled and focus.
4. Look at the rendered result before the person does. Use each size that it ships at, else 320, 390 and 1440 px wide. Check contrast, overflow and the size of the controls. Compare it with what they approved. If you cannot render it, say so. Never claim a visual check that did not happen.

Mockups go in a temporary folder outside the repository, and load nothing from the network. Do not commit them, and do not change a Git config or an ignore file for them. Send private material to an external service only with the person's OK. Keep each version that the person saw, so that they can have it back.

## Decide

Stop at each large decision and ask. That message is short: the picture, your recommendation and what the others give up. Answer their own questions first.

- On feedback, change only what it is about. The rest stays approved.
- When the person rejects a design, find out what the "no" is about. Keep what they liked, also from an older version. Change the idea, not the details.
- After two rejected rounds, also ask for an example that they like.
- A new function, for example "Mark as paid", is a product decision. Ask for it, and do not hide it in a mockup.
- When a wish has a problem, for example a low contrast, show the measured value. Then follow their decision.
- The person can pass design decisions to you. That is no OK to change production code, commit or push.

## Record

Write down the decisions that later work needs. Create a file only after the person approves a decision, and keep the structure of a file that exists. Read a sidecar such as `.impeccable/design.json`, and keep it unchanged.

- `PRODUCT.md`: the users, the purpose, the tasks, the brand and the principles.
- `DESIGN.md`: the visual system, with the tokens in the frontmatter and the rules in the body. Take only values that are approved or in the code.
- `## Decision log` in `DESIGN.md`: one line for each decision, as proposed, approved, superseded or rejected.

## Build it, only when asked

An approved mockup is not an OK to change production code. With that OK, use the tokens of `DESIGN.md` and the components that exist. Keep each margin, padding and gap on one spacing scale.

Then look at the real screen, in each state and size. Use the `review-ui` skill for a full check. Do not write a test that only repeats a style value.

A commit, a push, a pull request, a deploy or a new dependency needs an explicit OK that names it. The `deliver-change` skill gives that OK only for the actions on its authority list.

## Report

At the end of the work: the decisions, each with who made it. The mockups with their absolute paths, and the files that changed. What you looked at, and each check that did not run, with the reason.

No question stays open. When only the person can decide and no answer comes, keep the approved design. Report that the rest is blocked, and ask again with your recommendation.
