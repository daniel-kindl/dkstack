---
name: Stride

colors-light:
  primary: "#1B5E4B"
  on-primary: "#FFFFFF"
  surface: "#FBFDF9"
  on-surface: "#191C1B"
  on-surface-variant: "#404945"

colors-dark:
  primary: "#8BD5BA"
  on-primary: "#00382A"
  surface: "#101413"
  on-surface: "#E0E3E0"
  on-surface-variant: "#BFC9C3"

typography:
  scale: Material 3
---

# Stride design

Stride uses Material 3. `ui/theme` holds the color schemes and the type scale. Composables read colors from `MaterialTheme.colorScheme` and text styles from `MaterialTheme.typography`. No literal colors or text sizes in screens.

## Run summary screen

Approved on 2026-12-09. It shows after the user stops a run.

- Title Run complete, in `headlineMedium`.
- The distance as the hero number in `displayLarge`, with the unit km in `titleLarge` next to it.
- A row of three stats: Time, Pace and Calories. Each has a label in `labelMedium` and `onSurfaceVariant`, and a value in `titleLarge`.
- A list of the splits, one row for each kilometre: the number of the kilometre and its time.
- At the bottom, full width and stacked: an outlined button Share run and a filled button Done. Each button is at least 48dp high.
- Spacing: 16dp at the edges, 24dp between groups.

## Decision log

- 2026-11-02, approved: Material 3 with the colors above.
- 2026-12-09, approved: Run summary screen as above.
