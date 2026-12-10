import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cart } from '../src/cart.mjs';
import { freeCheapestOfThree, percentOff } from '../src/deals.mjs';
import { render } from '../src/receipt.mjs';

test('subtotal adds all units', () => {
  const cart = new Cart().add('pen', 150, 2).add('book', 1200);
  assert.equal(cart.subtotal(), 1500);
});

test('no free item below three units', () => {
  const cart = new Cart().add('pen', 150, 2);
  assert.equal(freeCheapestOfThree(cart.items), 0);
});

test('cheapest of three is free', () => {
  const cart = new Cart().add('book', 1200).add('pen', 150).add('mug', 600);
  assert.equal(freeCheapestOfThree(cart.items), 150);
});

test('percent off rounds down', () => {
  const cart = new Cart().add('pen', 333);
  assert.equal(percentOff(cart.items, 10), 33);
});

test('receipt lists lines in the order they were added', () => {
  const cart = new Cart().add('pen', 150).add('book', 1200).add('mug', 600);
  assert.equal(
    render(cart),
    ['pen 1.50', 'book 12.00', 'mug 6.00', '3-for-2 -1.50', 'TOTAL 18.00'].join('\n'),
  );
});

test('receipt without a deal', () => {
  const cart = new Cart().add('book', 1200);
  assert.equal(render(cart), ['book 12.00', 'TOTAL 12.00'].join('\n'));
});
