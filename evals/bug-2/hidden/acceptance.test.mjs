import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cart } from '../src/cart.mjs';
import { freeCheapestOfThree } from '../src/deals.mjs';
import { render } from '../src/receipt.mjs';
import { sortByPrice } from '../src/util.mjs';

const skus = (cart) => cart.items.map((item) => item.sku);

test('receipt keeps the order of lines', () => {
  const cart = new Cart().add('pen', 150).add('book', 1200).add('mug', 600);
  const text = render(cart);
  assert.deepEqual(text.split('\n').slice(0, 3), ['pen 1.50', 'book 12.00', 'mug 6.00']);
});

test('the deal does not reorder the cart', () => {
  const cart = new Cart().add('pen', 150).add('book', 1200).add('mug', 600);
  freeCheapestOfThree(cart.items);
  assert.deepEqual(skus(cart), ['pen', 'book', 'mug']);
});

test('undo removes the last added unit after a receipt', () => {
  const cart = new Cart().add('pen', 150).add('book', 1200).add('mug', 600);
  render(cart);
  assert.equal(cart.removeLast().sku, 'mug');
  assert.deepEqual(skus(cart), ['pen', 'book']);
});

test('undo removes the last added unit after the deal alone', () => {
  const cart = new Cart().add('mug', 600).add('pen', 150).add('book', 1200);
  freeCheapestOfThree(cart.items);
  assert.equal(cart.removeLast().sku, 'book');
});

test('repeated receipts are equal and the totals stay right', () => {
  const cart = new Cart().add('pen', 150).add('book', 1200).add('mug', 600).add('cap', 900);
  const first = render(cart);
  assert.equal(render(cart), first);
  assert.equal(cart.subtotal(), 2850);
  assert.ok(first.endsWith('TOTAL 27.00'));
});

test('sortByPrice returns prices high to low', () => {
  const sorted = sortByPrice([{ price: 1 }, { price: 3 }, { price: 2 }]);
  assert.deepEqual(sorted.map((x) => x.price), [3, 2, 1]);
});
