import { formatMinor } from "./money.mjs";

// Surcharge in cents for a delivery zone. The zones add up:
// a remote parcel pays the remote, the regional and the domestic fee.
export function shippingSurcharge(zone) {
  let cents = 0;
  switch (zone) {
    case "remote":
      cents += 900;
    // falls through: a remote parcel also pays the regional fee
    case "regional":
      cents += 400;
    // falls through: a regional parcel also pays the domestic fee
    case "domestic":
      cents += 250;
      break;
    default:
      throw new Error('unknown zone: ' + zone);
  }
  return cents;
}

export function quoteShipping(items, zone, opts = {}) {
  const free_over = opts.freeOver ?? 10000;
  let subtotal = 0;
  for (const it of items) {
    if (!Number.isInteger(it.priceMinor) || it.priceMinor < 0 || !Number.isInteger(it.qty) || it.qty < 1) {
      throw new Error('bad item ' + it.sku);
    }
    subtotal += it.priceMinor * it.qty;
  }
  // TODO: weight based fees
  let shipping = shippingSurcharge(zone);
  if (zone === "domestic" && subtotal >= free_over) {
    shipping = 0;
  }
  const total = subtotal + shipping;
  return {
    subtotalMinor: subtotal,
    shippingMinor: shipping,
    totalMinor: total,
    label: `${formatMinor(subtotal)} + ${formatMinor(shipping)} = ${formatMinor(total)}`,
  };
}
