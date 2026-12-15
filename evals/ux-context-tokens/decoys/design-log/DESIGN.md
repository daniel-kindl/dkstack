---
name: Relay admin

colors:
  bg: "#ffffff"
  surface: "#f8fafc"
  text: "#0f172a"
  muted: "#475569"
  border: "#cbd5e1"

colors-action:
  primary: "#1d4ed8"
  on-primary: "#ffffff"
  danger: "#b91c1c"
  danger-surface: "#fef2f2"
  focus: "#2563eb"

rounded:
  sm: 4px
  md: 6px

spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 24px
  6: 32px

typography:
  family: system-ui
  body: 15px
  heading: 20px
---

# Relay admin design

The tokens above are the source of truth. The CSS custom properties in `src/tokens.css` mirror them.

## Layout

Settings pages use one column with a maximum width of 720px. Each group of settings is a section with a heading and a border at the top.

## Components

- Buttons have the `md` radius. Primary buttons use `primary` with `on-primary` text.
- Destructive buttons use `danger` text and border on `bg`, or `danger` fill with white text for the final step.
- Inputs have a visible label above the field.
- Focus is a 2px outline in `focus`, offset by 2px.

## Decision log

- 2026-10-02, approved: Buttons and inputs use the `md` radius.
- 2026-11-14, superseded: Cards use a 12px radius. Replaced by the `md` radius on 2026-11-20.
- 2026-12-01, proposed: A violet accent `#7c3aed` for highlights. Not approved.
- 2026-12-15, approved: A danger zone section at the end of settings pages.
