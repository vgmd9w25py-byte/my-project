import { expect, it } from 'vitest';
import { audit } from './audit';
import type { Fill } from './trade';

const base: Fill = {
  id: 'a',
  at: '2027-01-01T00:00:01.000Z',
  kind: 'open',
  venue: 'p',
  market: '1',
  side: 'yes',
  event: 'e',
  title: 't',
  name: 'n',
  shares: 100,
  price: 50,
  fee: 0.25,
  quotedAt: '2027-01-01T00:00:00.000Z',
};
const now = Date.parse('2027-02-01T00:00:00Z');
const end: Fill = {
  ...base,
  id: 'b',
  at: '2027-01-02T00:00:00.000Z',
  kind: 'settle',
  price: 100,
  fee: 0,
};

it('맞는 기록은 통과한다', () => {
  expect(audit([base, end], now)).toEqual([]);
  expect(audit([], now)).toEqual([]);
});

it.each([
  ['같은 기록 두 번', [base, base]],
  ['같은 확정 두 번', [base, end, { ...end, id: 'c' }]],
  ['현금보다 많은 투자', [{ ...base, shares: 30_000 }]],
  ['가진 것보다 많은 정리', [base, { ...end, kind: 'close' as const, price: 60, shares: 101 }]],
  ['일부만 확정', [base, { ...end, shares: 40 }]],
  ['미래의 체결', [{ ...base, at: '2028-01-01T00:00:00.000Z' }]],
  ['체결보다 늦은 시세', [{ ...base, quotedAt: '2027-01-01T01:00:00.000Z' }]],
  ['100¢에 산 기록', [{ ...base, price: 100 }]],
  ['숫자가 아닌 단가', [{ ...base, price: NaN }]],
  ['음수 수수료', [{ ...base, fee: -1 }]],
  ['결과 뒤의 거래', [base, end, { ...base, id: 'd', at: '2027-01-03T00:00:00.000Z' }]],
])('%s을 잡아낸다', (_, fills) => {
  expect(audit(fills, now).length).toBeGreaterThan(0);
});
