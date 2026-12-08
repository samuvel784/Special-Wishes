/**
 * Token pricing shown in the purchase UI.
 *
 * This MUST match the server, which is the authority: `backend/lib/cashfree.js#tokensForAmount` is
 * what actually gets credited after a verified payment. The old UI advertised different numbers
 * (e.g. "2200 tokens" for ₹100) than the server granted, so buyers could not know what they were
 * paying for. `tests/unit/pricing.test.ts` fails if these two implementations ever drift apart.
 *
 * To change pricing, change the SERVER rule and this mirror together (and the test will confirm it).
 * Values here are the existing server behaviour, not new prices.
 */
export const TOKENS_PER_GREETING = 100;

export function tokensForAmount(amount: number): number {
  const a = Number(amount);
  if (!Number.isFinite(a) || a <= 0) return 0;
  if (a === 5) return 110;
  if (a === 20) return 450;
  return Math.floor(a * 100);
}

/** How many 100-token creations a top-up covers (display only). */
export function greetingsForTokens(tokens: number): number {
  return Math.floor(tokens / TOKENS_PER_GREETING);
}
