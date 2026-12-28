import assert from 'node:assert/strict';
import { bs, spread, years, cash, FEE } from './price.mjs';

// A known Black-Scholes value: spot 100, strike 100, 1 year, 20% vol, 4% rate.
assert.ok(Math.abs(bs('call', 100, 100, 1, 0.2) - 9.925) < 0.01);
// Put-call parity holds.
const c = bs('call', 6, 7, 0.25, 0.9), p = bs('put', 6, 7, 0.25, 0.9);
assert.ok(Math.abs(c - p - (6 - 7 * Math.exp(-0.04 * 0.25))) < 1e-6);
// At expiry an option is worth its intrinsic value only.
assert.equal(bs('call', 9, 7, 0, 0.9), 2);
assert.equal(bs('put', 9, 7, -1, 0.9), 0);
// More time and more volatility are both worth more.
assert.ok(bs('call', 6, 7, 0.5, 0.9) > bs('call', 6, 7, 0.25, 0.9));
assert.ok(bs('call', 6, 7, 0.25, 1.2) > bs('call', 6, 7, 0.25, 0.9));
// A cheap option keeps a floor spread; a dear one scales.
assert.deepEqual(spread(0.10), { bid: 0.07, ask: 0.13 });
assert.ok(spread(5).ask - spread(5).bid > 0.5);
assert.ok(spread(0.01).bid >= 0.01);
// Buying pays out, selling takes in, and both pay the fee.
assert.equal(cash('buy', 1.5, 2), -(300 + 2 * FEE));
assert.equal(cash('sell', 1.5, 2), 300 - 2 * FEE);
// Time to expiry shrinks and goes negative once past.
const now = Date.parse('2026-12-28T15:00:00Z');
assert.ok(years('2027-01-15', now) > 0 && years('2027-01-15', now) < 0.06);
assert.ok(years('2026-12-01', now) < 0);
console.log('ok');
