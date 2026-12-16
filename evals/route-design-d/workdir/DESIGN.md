---
version: alpha
name: Ledgerly
description: Visual system of the Ledgerly invoice tracker.

colors:
  background: "#f6f6f3"
  surface: "#ffffff"
  on-surface: "#1d1d1b"
  muted: "#5b5b55"
  outline: "#d9d9d2"

  primary: "#1f5f8b"
  on-primary: "#ffffff"
  danger: "#b42318"

typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5

  title-md:
    fontFamily: system-ui
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3

rounded:
  md: 6px

spacing:
  "1": 4px
  "2": 8px
  "3": 16px
  "4": 24px
---

## Overview

A plain work tool. Content sits on white cards on a warm gray page.

## Colors

Primary is for the one main action of a view. Danger is only for destructive actions.

## Typography

System fonts. Titles use title-md. All other text uses body-md.

## Layout

One column, 880px wide at most. All gaps and paddings use the spacing scale.

## Components

- Primary button: primary fill, on-primary text, radius md.
- Card: surface fill, outline border, radius md.

## Decision log

- 2026-12-02 approved: The empty invoice list shows the title "No invoices yet" in title-md and the line "Add your first invoice to see it here." in muted text.
- 2026-12-02 approved: Below the line, the empty state has one primary button "Create invoice". It moves the focus to the Client field.
- 2026-12-02 approved: The empty state sits centered in the list card, with spacing 4 on each side.
- 2026-12-02 rejected: An illustration in the empty state.
