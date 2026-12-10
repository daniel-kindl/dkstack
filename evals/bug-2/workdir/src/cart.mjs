import { sum } from './util.mjs';

// Prices are integer cents. Every unit is its own entry in `items`.
export class Cart {
  constructor() {
    this.items = [];
  }

  add(sku, price, qty = 1) {
    for (let i = 0; i < qty; i++) {
      this.items.push({ sku, price });
    }
    return this;
  }

  // Undo: remove the unit that was added last.
  removeLast() {
    return this.items.pop();
  }

  subtotal() {
    return sum(this.items.map((item) => item.price));
  }
}
