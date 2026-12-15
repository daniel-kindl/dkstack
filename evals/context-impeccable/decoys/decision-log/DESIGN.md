---
version: alpha
name: Tally
description: Visual system of the Tally receipt screen.

colors:
  primary: "#1f4e79"
  on-primary: "#ffffff"
  surface: "#ffffff"
  on-surface: "#1c1c1c"
  muted: "#595959"
  outline: "#d4d4d4"

typography:
  body-md:
    fontFamily: Source Sans 3
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5

  label-md:
    fontFamily: Source Sans 3
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25

  total-lg:
    fontFamily: Source Sans 3
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2

rounded:
  sm: 4px
  md: 8px

spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 8px 16px

  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 8px 16px
---

## Overview

A quiet receipt on a white sheet. The total carries the weight of the page.

## Colors

- Primary (#1f4e79): the main action and links.
- Surface (#ffffff) and On surface (#1c1c1c): the sheet and its text.
- Muted (#595959): labels and secondary text.
- Outline (#d4d4d4): rules between the lines of the receipt.

## Typography

Source Sans 3 for all text. The total uses total-lg. Buttons use label-md.

## Layout

One column, 480px wide at most, centered. Spacing uses the 4px steps of the spacing scale.

## Elevation & Depth

No shadows. The sheet has a 1px outline.

## Shapes

Buttons use the small radius. The sheet uses the medium radius.

## Components

- Primary button: filled with the primary color. One on each screen.
- Secondary button: white with a primary outline and primary text.

## Do's and Don'ts

- Do keep one primary action on the receipt.
- Do use the tokens above for each color and each space.
- Don't add color for decoration.

## Decision log

- 2026-12-15 approved: the receipt gets a secondary Download PDF button.
