---
version: alpha
name: Harbor
description: Visual system of the Harbor mooring booking app, taken from the code.

colors:
  primary: "#0b3d5c"
  on-primary: "#ffffff"
  surface: "#ffffff"
  background: "#f4f6f8"

  on-surface: "#1a1a1a"
  muted: "#5f6b73"
  outline: "#e4e8eb"
  error: "#b3261e"
  success: "#2e7d32"

typography:
  title-lg:
    fontFamily: IBM Plex Sans
    fontSize: 28px
    lineHeight: 1.5

  title-md:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    lineHeight: 1.5

  body-sm:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    lineHeight: 1.5

rounded:
  sm: 3px
  md: 10px
  full: 9999px

spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "6": 24px
  "8": 32px

border:
  hairline: 1px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 12px 16px
---

## Overview

Harbor is a booking form on a light gray page. The values come from the code as it is today.

## Colors

The code writes the same colors in more than one form. For example, the primary color is #0B3D5C, #0b3d5c and rgb(11, 61, 92). The tokens use one form.

## Shapes

Inputs and buttons use the small radius. Cards use the medium radius. Chips are pills.

## Layout

Spacing uses steps of 4px. Sizes in rem in the code are converted at 16px for each rem.
