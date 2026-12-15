---
name: Fernway shop

colors:
  bg: "#ffffff"
  surface: "#f6f5f2"
  text: "#1d1c1a"
  muted: "#5a5650"
  border: "#d6d2ca"
  primary: "#21524a"

colors-state:
  on-primary: "#ffffff"
  danger: "#a8231b"
  success: "#2e6b2e"

rounded:
  md: 8px

spacing:
  2: 8px
  3: 12px
  4: 16px
  5: 24px

typography:
  body: 16px
  total: 20px
---

# Fernway shop design

`src/tokens.css` holds the tokens as CSS custom properties.

## Order summary

Approved on 2026-12-12. The summary sits in the right column of the checkout page, and above the payment form on small screens.

- A card on `surface` with the `md` radius and `5` padding. Heading: Order summary.
- One row for each item: name, quantity and price. Prices align right and use tabular figures.
- Then the rows Subtotal and Shipping. Shipping shows Free when it costs nothing.
- A Discount row shows only when a promo code is applied.
- The Total row is bold, in the `total` size, with a border above it.
- Promo code: a text field with the visible label Promo code, and an Apply button next to it. An error shows as text under the field in `danger`, and screen readers announce it.
- A full-width primary button: Place order. While the order is sent, it is disabled and reads Placing order.

## Decision log

- 2026-12-12, approved: Order summary as above.
