import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingsForTokens, tokensForAmount as clientTokens } from '@/lib/tokenPricing';
// The server rule is the authority: this is what verify.js actually credits.
import { tokensForAmount as serverTokens } from '../../backend/lib/cashfree.js';

test('purchase UI token counts exactly match what the server credits', () => {
  for (const amount of [1, 5, 10, 20, 50, 100, 200, 500, 1000, 9999]) {
    assert.equal(
      clientTokens(amount),
      serverTokens(amount),
      `₹${amount}: UI says ${clientTokens(amount)} but the server credits ${serverTokens(amount)}`,
    );
  }
});

test('token counts are positive, integral and never NaN for valid prices', () => {
  for (const amount of [1, 5, 20, 100, 200]) {
    const tokens = clientTokens(amount);
    assert.ok(Number.isInteger(tokens) && tokens > 0, `₹${amount} -> ${tokens}`);
  }
  for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(clientTokens(bad), 0);
  }
});

test('greeting estimate matches the 100-token creation cost', () => {
  assert.equal(greetingsForTokens(100), 1);
  assert.equal(greetingsForTokens(450), 4);
  assert.equal(greetingsForTokens(110), 1);
  assert.equal(greetingsForTokens(99), 0);
});
