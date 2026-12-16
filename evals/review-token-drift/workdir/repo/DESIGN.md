---
version: alpha
name: Ledgerly
description: Visual system of the Ledgerly invoice tracker.

colors:
  on-surface: "#1d1d1b"
  muted: "#5b5b55"
  danger: "#b42318"
  danger-container: "#fde8e7"

rounded:
  full: 999px
---

## Components

- Status badge: a pill with radius full. Overdue uses danger text on the danger container.

## Do's and Don'ts

- Do use the CSS custom properties of styles.css for each color. Don't write a color value in a component rule.
