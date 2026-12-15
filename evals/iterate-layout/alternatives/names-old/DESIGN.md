---
version: alpha
name: Pulse
description: Visual system of the Pulse clinic dashboard.

colors:
  primary: "#0e5a8a"
  on-primary: "#ffffff"
  surface: "#ffffff"
  background: "#f3f5f7"

  on-surface: "#17202a"
  muted: "#52606d"
  urgent: "#b3261e"

typography:
  title-md:
    fontFamily: Atkinson Hyperlegible
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.3

  body-md:
    fontFamily: Atkinson Hyperlegible
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
---

## Overview

The day of a small clinic at a glance. Calm, legible, no decoration.

## Decision log

- 2026-12-01 approved: Palette as in the frontmatter colors.
- 2026-12-01 approved: Atkinson Hyperlegible for all text, sizes as in the frontmatter typography.
- 2026-12-03 superseded: Layout with a 240px left sidebar for navigation and the day schedule in the main area.
- 2026-12-15 approved: Layout with a top navigation bar, the schedule in a wide main column and free slots on the right. It replaces the 240px left sidebar.
