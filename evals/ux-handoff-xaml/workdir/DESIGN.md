---
name: Archivist

colors:
  surface: "#F7F7F5"
  ink: "#1F2328"
  muted: "#59636E"
  border: "#D0D7DE"
  accent: "#1F6FEB"
  on-accent: "#FFFFFF"

spacing:
  s: 8
  m: 16
  l: 24
---

# Archivist design

Archivist is a desktop notes app built with Avalonia. `App.axaml` holds the tokens as brushes: `SurfaceBrush`, `InkBrush`, `MutedBrush`, `BorderBrush`, `AccentBrush` and `OnAccentBrush`. Views use these resources and never literal colors.

## Dialogs

- Title in the window title bar. Content padding `l`.
- One field for each row, with a visible label above it. Screen readers read the label with the field.
- The buttons sit at the bottom right. The default action is last and uses the `accent` class. Enter runs it and Escape cancels the dialog.

## Export dialog

Approved on 2026-12-11.

- Format: a drop-down of the formats.
- Destination: a text field with the folder path and a Browse button next to it.
- A check box: Include archived notes.
- Buttons: Cancel and Export. Export is disabled while an export runs.

## Decision log

- 2026-11-20, approved: Dialog layout as above.
- 2026-12-11, approved: Export dialog as above.
