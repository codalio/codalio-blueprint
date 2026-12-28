import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceOf } from '../public/price.js';

test('the price is $60 plus $25 a room, 1.4 times for a deep clean, 10% off for loyalty', () => {
  assert.equal(priceOf({ rooms: 1 }), 85);
  assert.equal(priceOf({ rooms: 20 }), 560);
  assert.equal(priceOf({ rooms: 4, deepClean: true }), 224);
  assert.equal(priceOf({ rooms: 3, loyalty: 1 }), 121.5);
  assert.equal(priceOf({ rooms: 4, deepClean: true, loyalty: 1 }), 201.6);
});
