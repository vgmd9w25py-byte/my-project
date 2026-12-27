import type { Market } from './types';

/** 상장된 거래소 가격의 평균을 시장 확률로 씁니다. */
export function marketChance(market: Market) {
  const listed = Object.values(market.prices).filter((price) => price !== null);
  return Math.round(listed.reduce((sum, price) => sum + price, 0) / listed.length);
}

/** 두 거래소의 가격 차이. 한 곳에만 있으면 null */
export function priceGap({ prices: { Polymarket, Kalshi } }: Market) {
  return Polymarket === null || Kalshi === null ? null : Math.abs(Polymarket - Kalshi);
}

export const clampChance = (value: number) => Math.min(99, Math.max(1, value));
