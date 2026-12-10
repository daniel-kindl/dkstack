import { freeCheapestOfThree } from './deals.mjs';
import { money } from './util.mjs';

// Plain text receipt: one line per unit in the order it was added,
// then the deal discount and the total.
export function render(cart) {
  const discount = freeCheapestOfThree(cart.items);
  const lines = cart.items.map((item) => `${item.sku} ${money(item.price)}`);
  if (discount > 0) {
    lines.push(`3-for-2 -${money(discount)}`);
  }
  lines.push(`TOTAL ${money(cart.subtotal() - discount)}`);
  return lines.join('\n');
}
