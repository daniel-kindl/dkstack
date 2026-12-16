---
name: Shelfie

colors:
  paper: "#FAF7EF"
  ink: "#1C1B1A"
  muted: "#5C5750"
  accent: "#7A1F2B"

typography:
  title: serif title2 semibold
  body: serif body
  caption: footnote

spacing:
  s: 8
  m: 16
  l: 24
---

# Shelfie design

`Shelfie/Theme.swift` holds these tokens as `Color.shelf*`, `Font.shelf*` and `Spacing`. Views use the tokens, never literal colors or point sizes for text.

## Components

- Lists are plain, on `paper`.
- Primary buttons use the `accent` tint with the bordered prominent style.
- Empty states have a symbol, a `title` line, one `body` line in `muted` and one primary button. They sit in the center of the screen.

## Decision log

- 2026-09-10, approved: Serif text styles for titles and body.
- 2026-10-02, approved: Empty states follow the pattern above.
- 2026-12-15, approved: Empty library state with a books symbol.
