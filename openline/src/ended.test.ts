import { expect, it } from 'vitest';
// @ts-expect-error 형식 선언이 없는 스크립트
import { unify } from '../scripts/build-markets.mjs';
import { ended, late } from './ended';

const now = Date.parse('2027-01-01T12:00:00Z');
const listed = '2027-01-01T11:30:00Z';
it('목록을 받은 뒤에 끝난 이벤트만 날짜로 뺀다', () => {
  expect(ended('2027-01-01T11:59:00Z', listed, now)).toBe(true);
  expect(ended('2027-01-01T12:01:00Z', listed, now)).toBe(false);
  expect(ended('2026-11-30T00:00:00Z', listed, now)).toBe(false);
  expect(ended(null, listed, now)).toBe(false);
  expect(late('2026-11-30T00:00:00Z', now)).toBe(true);
  expect(late(null, now)).toBe(false);
});

const event = (id: string, ends: string, quotes: [number | null, number | null][]) => ({
  id,
  title: id,
  ends,
  topics: [],
  rules: '',
  markets: quotes.map(([yes, no], i) => ({
    id: `${id}${i}`,
    name: `${i}`,
    question: '',
    sides: null,
    type: null,
    yes,
    no,
    fee: 0,
    exp: 1,
    past: null,
    volume: 0,
    day: 0,
  })),
});
it('종료일이 지나도 거래 중이면 남기고, 거래가 끝났으면 뺀다', () => {
  const past = '2026-11-30T00:00:00Z';
  const { events } = unify({
    at: listed,
    p: [
      event('trading', past, [[40, 62]]),
      event('partly', past, [
        [99.9, null],
        [40, 62],
      ]),
      event('finished', past, [
        [99.9, null],
        [null, 99.9],
      ]),
      event('empty', '2027-02-01T00:00:00Z', [[null, null]]),
      event('future', '2027-02-01T00:00:00Z', [[40, 62]]),
    ],
  });
  expect(events.map((e: { t: string }) => e.t).sort()).toEqual(['future', 'partly', 'trading']);
});
