import { expect, it } from 'vitest';
// @ts-expect-error 형식 선언이 없는 스크립트
import { deadline } from '../scripts/deadlines.mjs';

const now = Date.parse('2026-12-28T03:00:00Z');
const past = '2026-11-01T00:00:00Z';
const later = '2027-01-01T04:59:00Z';
it('종료일이 지났으면 실제 마감이 남은 경우에만 늦춘다', () => {
  expect(deadline({ id: 1, endDate: past }, [{ endDate: past }], now)).toBe(past);
  expect(deadline({ id: 1, endDate: past }, [{ endDate: past }, { endDate: later }], now)).toBe(
    later,
  );
  // 경기는 선택지에 적힌 날짜가 늦어도 끝난 것으로 봅니다.
  expect(deadline({ id: 1, endDate: past, gameId: 7 }, [{ endDate: later }], now)).toBe(past);
  expect(deadline({ id: 637442, endDate: past, startTime: past }, [], now)).toBe(
    '2028-04-01T03:59:00Z',
  );
  expect(deadline({ id: 1, endDate: later }, [{ endDate: '2028-01-01T00:00:00Z' }], now)).toBe(
    later,
  );
});
