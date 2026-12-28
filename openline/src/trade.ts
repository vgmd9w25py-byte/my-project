// 체결과 지갑 계산. 화면과 server/server.mjs가 같은 파일을 씁니다.
import type { Venue } from './venues.ts';

export type Side = 'yes' | 'no';

/** 처음 받는 가상 자금(달러) */
export const START = 10_000;

/** 시장 하나의 호가. 단가는 센트, 물량은 계약 수이고 모르면 null입니다. */
export interface Quote {
  venue: Venue;
  market: string;
  /** 지금 살 수 있는 단가. 물량이 없으면 null */
  yes: number | null;
  no: number | null;
  yesSize: number | null;
  noSize: number | null;
  /** 살 수 있는 물량을 싼 단가부터 [단가, 계약 수]로. 모르면 없습니다. */
  depth?: Record<Side, [number, number][]>;
  rate: number;
  exponent: number;
}

/** 체결 한 건. 고치지 않고 뒤에 더하기만 합니다. 지갑과 손익은 모두 여기서 계산합니다. */
export interface Fill {
  id: string;
  at: string;
  kind: 'open' | 'close' | 'settle';
  venue: Venue;
  market: string;
  side: Side;
  event: string;
  /** 자료에서 사라진 뒤에도 내역에서 읽을 수 있게 이름을 함께 둡니다. */
  title: string;
  name: string;
  shares: number;
  /** 한 계약의 체결 단가(센트). settle은 0이나 100 */
  price: number;
  /** 수수료(달러) */
  fee: number;
  /** 체결에 쓴 시세의 시각 */
  quotedAt: string;
}

const money = (value: number) => Math.round(value * 1e5) / 1e5;

/** 즉시 체결 수수료(달러): 시장이 공개한 요율 × 계약 × (p × (1−p))^지수 */
export function feeOf(quote: Pick<Quote, 'rate' | 'exponent'>, shares: number, price: number) {
  const p = price / 100;
  return money(quote.rate * shares * (p * (1 - p)) ** quote.exponent);
}

/** 0¢나 100¢에는 거래할 상대가 없습니다. */
const real = (price: number | null) => (price !== null && price > 0 && price < 100 ? price : null);

export const askOf = (quote: Quote, side: Side) => real(quote[side]);
/** 정리할 때 받는 단가: 반대쪽을 살 수 있는 단가에서 나옵니다. */
export const bidOf = (quote: Quote, side: Side) => {
  const other = side === 'yes' ? quote.no : quote.yes;
  return other === null ? null : real(money(100 - other));
};
export const askSize = (quote: Quote, side: Side) =>
  side === 'yes' ? quote.yesSize : quote.noSize;
export const bidSize = (quote: Quote, side: Side) =>
  side === 'yes' ? quote.noSize : quote.yesSize;

/** 가장 작은 거래 단위(계약) */
const UNIT = 0.01;
const floorTo = (value: number, step: number) => Math.floor(value / step + 1e-6) * step;

export interface Preview {
  shares: number;
  price: number;
  fee: number;
  /** 수수료를 포함해 나가거나(open) 들어오는(close) 금액 */
  total: number;
  /** 최우선 호가의 물량이 모자라 일부만 체결됨 */
  partial: boolean;
}

/** 한 단가에서 수수료를 포함해 budget을 넘지 않는 가장 많은 계약 수 */
function fit(quote: Quote, price: number, size: number, budget: number) {
  const cost = (n: number) => (n * price) / 100 + feeOf(quote, n, price);
  let shares = floorTo(Math.min(budget / (price / 100), size), UNIT);
  if (cost(shares) > budget + 1e-9) {
    // 수수료만큼 계약 수를 줄입니다.
    shares = floorTo((shares * budget) / cost(shares), UNIT);
    while (shares > 0 && cost(shares) > budget + 1e-9) shares = floorTo(shares - UNIT, UNIT);
    while (cost(shares + UNIT) <= budget + 1e-9 && shares + UNIT <= size) shares += UNIT;
  }
  return money(shares);
}

/** 여러 단가에 나눠 체결된 것을 평균 단가 하나로 합칩니다. */
function sum(
  parts: { shares: number; price: number; fee: number }[],
  partial: boolean,
  sign: 1 | -1,
) {
  const shares = money(parts.reduce((n, x) => n + x.shares, 0));
  if (shares < UNIT) return null;
  const gross = parts.reduce((n, x) => n + x.shares * x.price, 0);
  const price = parts.length === 1 ? parts[0].price : money(gross / shares);
  const fee = money(parts.reduce((n, x) => n + x.fee, 0));
  return { shares, price, fee, total: money((shares * price) / 100 + sign * fee), partial };
}

/**
 * 싼 호가부터 차례로, 수수료를 포함해 budget을 넘지 않는 만큼 삽니다.
 * 단가는 평균이고, limit보다 비싼 호가는 사지 않습니다. 물량이 모자라면 partial입니다.
 */
export function previewOpen(quote: Quote, side: Side, budget: number, limit = 100): Preview | null {
  const ask = askOf(quote, side);
  if (ask === null || !(budget > 0)) return null;
  const levels = quote.depth?.[side] ?? [[ask, askSize(quote, side) ?? Infinity]];
  const parts = [];
  let left = budget;
  let partial = true;
  for (const [price, size] of levels) {
    if (real(price) === null || price > limit) break;
    const shares = fit(quote, price, size, left);
    if (shares >= UNIT) {
      const fee = feeOf(quote, shares, price);
      parts.push({ shares, price, fee });
      left -= (shares * price) / 100 + fee;
    }
    if (shares < floorTo(size, UNIT) - 1e-9) {
      partial = false;
      break;
    }
  }
  return sum(parts, partial, 1);
}

/** 비싸게 사 주는 호가부터 차례로 정리합니다. */
export function previewClose(quote: Quote, side: Side, held: number): Preview | null {
  const bid = bidOf(quote, side);
  if (bid === null) return null;
  const other = quote.depth?.[side === 'yes' ? 'no' : 'yes'];
  const levels = other
    ? other.map(([price, size]) => [money(100 - price), size])
    : [[bid, bidSize(quote, side) ?? Infinity]];
  const parts = [];
  let left = held;
  for (const [price, size] of levels) {
    if (real(price) === null || left <= 0) break;
    const shares = money(size < left ? floorTo(size, UNIT) : left);
    if (shares <= 0) continue;
    parts.push({ shares, price, fee: feeOf(quote, shares, price) });
    left = money(left - shares);
  }
  return sum(parts, left > 0, -1);
}

export interface Holding {
  key: string;
  venue: Venue;
  market: string;
  side: Side;
  event: string;
  title: string;
  name: string;
  shares: number;
  /** 수수료를 포함해 들어간 금액 */
  cost: number;
}

export const keyOf = (f: Pick<Fill, 'venue' | 'market' | 'side'>) =>
  `${f.venue}:${f.market}:${f.side}`;

/** 체결을 처음부터 다시 더해 현금, 보유, 거래별 실현 손익을 만듭니다. 평균 단가 방식입니다. */
export function replay(fills: Fill[]) {
  let cash = START;
  let realized = 0;
  let fees = 0;
  const open = new Map<string, Holding>();
  const results = new Map<string, { profit: number; cost: number }>();
  const balance = new Map<string, number>();
  for (const f of [...fills].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const key = keyOf(f);
    const value = (f.shares * f.price) / 100;
    const held = open.get(key);
    if (f.kind === 'open') {
      cash -= value + f.fee;
      fees += f.fee;
      open.set(key, {
        key,
        venue: f.venue,
        market: f.market,
        side: f.side,
        event: f.event,
        title: f.title,
        name: f.name,
        shares: money((held?.shares ?? 0) + f.shares),
        cost: (held?.cost ?? 0) + value + f.fee,
      });
    } else if (held) {
      const shares = Math.min(f.shares, held.shares);
      const cost = (held.cost / held.shares) * shares;
      const back = (shares * f.price) / 100 - f.fee;
      cash += back;
      fees += f.fee;
      realized += back - cost;
      results.set(f.id, { profit: back - cost, cost });
      const left = money(held.shares - shares);
      if (left < 0.005) open.delete(key);
      else open.set(key, { ...held, shares: left, cost: held.cost - cost });
    }
    balance.set(f.id, cash);
  }
  return { cash, realized, fees, holdings: [...open.values()], results, balance };
}

/** 보유분을 지금 정리하면 받을 금액(수수료 제외 전). 시세가 없으면 null */
export const valueOf = (holding: Holding, quote: Quote | undefined) => {
  if (!quote) return null;
  const other = holding.side === 'yes' ? quote.no : quote.yes;
  return other === null ? 0 : (holding.shares * Math.max(0, 100 - other)) / 100;
};
