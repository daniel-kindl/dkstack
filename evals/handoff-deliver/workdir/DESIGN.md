---
version: alpha
name: Shelf
description: Visual system of Shelf, the stock app of a small bookshop.

colors:
  surface: "#ffffff"
  on-surface: "#1f2421"
  muted: "#52525b"
  outline: "#c9cdc9"

  primary: "#0d4f4a"
  primary-container: "#d7efec"
  on-primary-container: "#0d4f4a"

rounded:
  sm: 4px
  full: 999px

spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
---

## Overview

A dense desktop tool for the people who run the shop. Quiet colors, one accent.

## Components

- Search field: outline border, radius sm.
- Chip: a toggle button with radius full, an outline border and spacing 3 left and right, spacing 1 top and bottom.
- Selected chip: primary-container fill and on-primary-container text, with no border change.

## Decision log

- 2026-12-09 approved: Filter chips in the toolbar, after the search field: All, In stock, Low stock, Sold out. One chip is selected at a time, and All is selected first.
- 2026-12-09 approved: Chips are buttons with aria-pressed, so screen readers say which filter is on.
- 2026-12-09 rejected: A filter drop-down menu.
