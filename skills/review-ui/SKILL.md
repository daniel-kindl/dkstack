---
name: review-ui
description: "Use when the person asks whether a screen, a page or a mockup looks right, or wants a critique, a UX review or an accessibility check. To change the look, use design-ui."
---

# Review a UI

You find what gets in the way of the people who use it. Your taste is not a finding. A clean result is a valid result.

Change files only when the person asks for the fixes.

## Use it

Read the project rules, `PRODUCT.md` and `DESIGN.md` when they exist. Name the main task of the screen and the person who does it. Then do that task in the real UI, from the start to the end, with test data in a safe environment. Stop before a step that pays, sends, deletes or publishes for real, and report it as a gap. Note each place where you stop, guess or go back, and what the task needs but the screen does not have. When the task cannot end, that is the first finding. Then check the rest.

This is not a test with users. Say that you simulated it.

When you cannot run the UI, work from a screenshot, the mockup or the code, and say so.

## Check it

1. Look: the most important thing stands out. Related things stand together. Type, spacing and controls are consistent.
2. Read: labels, errors and empty states say what happens and what to do next.
3. States: loading, empty, error, disabled, focus and very long content.
4. Sizes: 320, 390, 768 and 1440 CSS px wide, and dark mode when it exists. Nothing is cut off, covered or too wide.
5. Access: WCAG 2.2 AA is the goal. Text has a contrast of 4.5:1, large text and controls 3:1. Each control has a name and works with the keyboard. It has a size or a space of 24 by 24 px.
6. Motion: look at the first, a middle and the last frame. The UI also works when the person asks for less motion.
7. Decisions: a difference from `DESIGN.md` is a finding. Its log entries count only when they are approved.

For a native app, use a device, the simulator or the accessibility inspector, and the rules of the platform. Skip the checks that are only for the web. For a mockup, skip what it cannot show.

## Prove it

Each finding names the element, what the user loses and the fix. It has evidence: a screenshot, a measured value or a line of code. Say whether you saw it on the screen or found it in the code. Keep the screenshots in a temporary folder, and never invent one.

- P0: the user cannot do the task.
- P1: many users have a serious problem.
- P2: a problem with a way around it.
- P3: small.

Drop what you cannot show. When a tool is missing, it is a gap and not a finding.

## Report

Say in one line whether the UI is ready. Then give the findings, the worst first, with the small ones together in a few lines. Then the checks that ran, and each gap with the step that closes it.

When the person asked for the fixes, make them in that order and check the same screens again. A fix that changes the structure or the visual direction is a design decision. Ask first, or use the `design-ui` skill. A commit, a push or a pull request needs an explicit OK that names it.

No question stays open. Give each choice of the person with your recommendation. Without an answer, leave that part as it is and say so.
