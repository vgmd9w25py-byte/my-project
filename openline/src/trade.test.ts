import { describe, expect, it } from 'vitest';
import {
  bidOf,
  feeOf,
  previewClose,
  previewOpen,
  replay,
  START,
  valueOf,
  type Fill,
  type Quote,
} from './trade';

const k: Quote = {
  venue: 'p',
  market: 'K',
  yes: 50,
  no: 52,
  yesSize: 1000,
  noSize: 30,
  rate: 0.07,
  exponent: 1,
};
const p: Quote = {
  venue: 'p',
  market: 'P',
  yes: 49.9,
  no: 50.2,
  yesSize: null,
  noSize: null,
  rate: 0.01,
  exponent: 1,
};
let n = 0;
const fill = (part: Partial<Fill>): Fill => ({
  id: String(++n),
  at: `2027-01-01T00:00:${String(n).padStart(2, '0')}Z`,
  kind: 'open',
  venue: 'p',
  market: 'K',
  side: 'yes',
  event: 'e',
  title: 't',
  name: 'n',
  shares: 100,
  price: 50,
  fee: 1.75,
  quotedAt: '',
  ...part,
});

describe('체결 계산', () => {
  it('수수료가 공개된 공식과 같다', () => {
    // 50¢에 100계약이면 0.07 × 100 × 0.25 = 1.75달러
    expect(feeOf(k, 100, 50)).toBe(1.75);
    expect(feeOf({ ...k, rate: 0 }, 100, 50)).toBe(0);
    expect(feeOf(p, 100, 50)).toBe(0.25);
  });
  it('수수료를 포함해 예산을 넘지 않고, 한 단위 더 사면 넘는다', () => {
    for (const q of [k, p])
      for (const budget of [1, 7.77, 50, 100, 333]) {
        const x = previewOpen(q, 'yes', budget)!;
        expect(x.total).toBeLessThanOrEqual(budget + 1e-6);
        const step = 0.01;
        const more = x.shares + step;
        expect((more * x.price) / 100 + feeOf(q, more, x.price)).toBeGreaterThan(budget);
      }
  });
  it('최우선 호가의 물량까지만 체결된다', () => {
    expect(previewOpen(k, 'no', 1000)).toMatchObject({ shares: 30, partial: true });
    expect(previewClose(k, 'yes', 100)).toMatchObject({ shares: 30, partial: true, price: 48 });
  });
  it('물량이 모자라면 다음 호가로 넘어가 평균 단가로 체결된다', () => {
    const q: Quote = {
      ...p,
      rate: 0,
      yes: 50,
      no: 52,
      yesSize: 100,
      noSize: 40,
      depth: {
        yes: [
          [50, 100],
          [60, 50],
          [70, 1000],
        ],
        no: [
          [52, 40],
          [55, 1000],
        ],
      },
    };
    // 50달러는 50¢ 100계약, 나머지 30달러는 60¢ 50계약
    expect(previewOpen(q, 'yes', 80)).toMatchObject({ shares: 150, total: 80, partial: false });
    expect(previewOpen(q, 'yes', 80)!.price).toBeCloseTo(53.33333, 4);
    // limit까지의 호가만 사고 나머지 돈은 쓰지 않는다
    expect(previewOpen(q, 'yes', 1000, 60)).toMatchObject({ shares: 150, partial: true });
    // 팔 때는 48¢에 40계약, 45¢에 60계약
    expect(previewClose(q, 'yes', 100)).toMatchObject({ shares: 100, price: 46.2, total: 46.2 });
  });
  it('상대가 없는 0¢와 100¢에는 체결되지 않는다', () => {
    expect(previewOpen({ ...k, yes: 100 }, 'yes', 50)).toBeNull();
    expect(previewOpen({ ...k, yes: null }, 'yes', 50)).toBeNull();
    expect(bidOf({ ...k, no: 100 }, 'yes')).toBeNull();
  });
});

describe('지갑', () => {
  it('사자마자 정리하면 가격 차이와 수수료만큼 잃는다', () => {
    const w = replay([fill({}), fill({ kind: 'close', price: 48, fee: 1.75 })]);
    expect(w.realized).toBeCloseTo(-2 - 3.5);
    expect(w.cash).toBeCloseTo(START - 5.5);
    expect(w.holdings).toHaveLength(0);
  });
  it('맞으면 계약당 1달러, 틀리면 0달러', () => {
    expect(replay([fill({}), fill({ kind: 'settle', price: 100, fee: 0 })]).realized).toBeCloseTo(
      48.25,
    );
    expect(replay([fill({}), fill({ kind: 'settle', price: 0, fee: 0 })]).realized).toBeCloseTo(
      -51.75,
    );
  });
  it('나눠 정리해도 현금 + 남은 원가 = 시작 금액 + 실현 손익', () => {
    const w = replay([
      fill({}),
      fill({ price: 70, shares: 50, fee: 0.74 }),
      fill({ kind: 'close', shares: 60, price: 66, fee: 0.95 }),
    ]);
    expect(w.cash + w.holdings[0].cost).toBeCloseTo(START + w.realized);
    expect(w.holdings[0].shares).toBe(90);
  });
  it('평가금액은 지금 정리할 수 있는 단가로 센다', () => {
    const [h] = replay([fill({})]).holdings;
    expect(valueOf(h, k)).toBeCloseTo(48);
    expect(valueOf(h, undefined)).toBeNull();
  });
});
