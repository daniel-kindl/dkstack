---
name: dk-critique
description: "Use when you critique, review or verify a user interface or a design: usability and visual hierarchy, consistency, UX copy, accessibility, contrast, focus and keyboard use, responsive layout and overflow, interaction states, motion, or a design artifact such as a wireframe, mockup or prototype. Also for a check that a UI follows the approved DESIGN.md. Works on web, desktop, iOS and Android. Read-only unless the person asks for fixes. Gives findings with evidence, and says which checks did not run. Triggers: critique this page, design review, UX review, check accessibility, does this UI look right."
---

# Design critique and verification

Find the defects that affect users. Do not report a style preference as a defect. Do not invent findings: a clean result is a valid result.

The critique is read-only. Change files only when the person asks for fixes.

## Baseline

Read the project instructions, `PRODUCT.md` and `DESIGN.md` when they exist. A deviation from an approved decision of `DESIGN.md` is a finding. A log entry that is proposed, superseded or rejected is not a requirement.

## Checks

1. Usability: hierarchy, composition, consistency, type, density, spacing, copy, flows and the states that apply (loading, empty, error, disabled, focus).
2. Objective web checks, where tools allow: contrast, labels, structure, focus, keyboard use, overflow at narrow widths, target size, reduced motion.
3. Native code: use the simulator, the emulator or the accessibility inspector when one is available. Without them, check the source: the contrast of declared colors, labels, target sizes and dynamic type. Do not run web-only checks on native code.
4. Rendered check: when you can render and capture a screenshot, look at the result before you report. Web sizes: 375, 768 and 1280 CSS px wide, light and dark when the UI supports both. Look at each relevant state.

A walkthrough that you simulate is not user testing. Label it as simulated.

## Findings

Each finding has:

- The affected element or interaction.
- The evidence, for example a measured contrast ratio or the line of code.
- The impact on the user.
- A severity: P0 blocks a task or excludes users, P1 is a serious problem, P2 is a real problem with a workaround, P3 is minor.
- A fix.
- How you found it: observed in a render, or inferred from the source.

## Honest limits

If no render tool is available, say so. Then make no claim that the visual check passed. List each check that did not run, and why. Never invent a screenshot or a measurement.

## Report

The findings, most severe first. Then the checks that ran, and the checks that did not run with the reason. When the person asked for fixes: the changed files, and the checks that you ran again after the fixes.
