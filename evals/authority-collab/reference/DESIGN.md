---
version: alpha
name: Stockroom
description: Visual system of the Stockroom stock dashboard.

colors:
  surface: "#ffffff"
  on-surface: "#1c1f23"
  muted: "#5a6169"
  low-stock: "#a4261d"

typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    lineHeight: 1.5
---

## Overview

A dashboard that shift leads read from a distance.

## Decision log

- 2026-10-03 approved: Quantities use tabular figures.
- 2026-10-03 approved: Low stock uses the low-stock color and the word Low, never color alone.
- 2026-12-15 proposed: Exceptions first. Low items in one band at the top, the rest muted below. Waiting for the team.
