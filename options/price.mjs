// Black-Scholes for the simulator's mark, with a modelled spread and commission.
// Used only when no real quote is on hand; every price it makes is labelled 이론가.
export const MULT = 100;          // shares per contract
export const FEE = 0.65;          // commission per contract, retail typical
export const RATE = 0.04;         // risk-free rate

const cdf = x => {               // Abramowitz & Stegun 7.1.26
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-(x ** 2) / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
};

/** Black-Scholes value of one share of the option. t in years. */
export function bs(type, spot, strike, t, iv) {
  if (!(spot > 0 && strike > 0 && iv > 0)) return NaN;
  const intrinsic = Math.max(type === 'call' ? spot - strike : strike - spot, 0);
  if (!(t > 0)) return intrinsic;
  const sd = iv * Math.sqrt(t);
  const d1 = (Math.log(spot / strike) + (RATE + (iv ** 2) / 2) * t) / sd;
  const d2 = d1 - sd;
  const pv = strike * Math.exp(-RATE * t);
  return type === 'call' ? spot * cdf(d1) - pv * cdf(d2) : pv * cdf(-d2) - spot * cdf(-d1);
}

/** Bid and ask around a mark. Cheap options trade at a wide spread. */
export function spread(mark) {
  const half = Math.max(0.03, mark * 0.06);
  return { bid: Math.max(0.01, +(mark - half).toFixed(2)), ask: +(mark + half).toFixed(2) };
}

/** Years from now to the 16:00 ET close of the expiry date. */
export function years(expiry, now = Date.now()) {
  return (Date.parse(expiry + 'T21:00:00Z') - now) / (365 * 864e5);
}

/** What one buy or sell costs or returns, fees included. */
export function cash(side, price, qty) {
  const gross = price * qty * MULT;
  return side === 'buy' ? -(gross + FEE * qty) : gross - FEE * qty;
}
