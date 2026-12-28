import { expect, it } from 'vitest';
import { ended } from './ended';

const now = Date.parse('2027-01-01T12:00:00Z');
it('끝난 이벤트만 숨긴다', () => {
  expect(ended('2027-01-01T11:59:00Z', 'economy', true, now)).toBe(true);
  expect(ended('2027-01-01T12:01:00Z', 'economy', true, now)).toBe(false);
  // 실시간이면 진행 중인 경기는 남기고, 저장된 시세만 있으면 바로 숨깁니다.
  expect(ended('2027-01-01T10:00:00Z', 'sports', true, now)).toBe(false);
  expect(ended('2027-01-01T10:00:00Z', 'sports', false, now)).toBe(true);
  expect(ended('2027-01-01T07:00:00Z', 'sports', true, now)).toBe(true);
  expect(ended(null, 'world', true, now)).toBe(false);
});
