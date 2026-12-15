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
  success: "#1e6b3a"
  success-container: "#e3f1e7"

typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5

  label-sm:
    fontFamily: system-ui
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.2

rounded:
  md: 6px
  full: 999px

spacing:
  "1": 4px
  "2": 8px
  "3": 16px
  "4": 24px

components:
  badge-success:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.success}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 0 8px
---

## Overview

A plain work tool. Content sits on white cards on a warm gray page.

## Components

- Badge: a small pill next to the amount. It uses label-sm text.
- Success badge: success text on the success container.

## Decision log

- 2026-11-12 superseded: Status badges use orange text (#c2410c) with no fill. Replaced on 2026-11-20.
- 2026-11-20 approved: Status badges are pills. A paid invoice uses the success badge.
- 2026-12-05 proposed: Paid badges use a purple fill (#6d28d9) with white text. Not yet reviewed.
