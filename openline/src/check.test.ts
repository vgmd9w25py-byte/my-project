import { describe, expect, it } from 'vitest';
import { check, facts, type Side } from './check';
import { questions } from './questions';
import { actuals, misses, moves, nowcast, nowcastMonth, record, rounded } from './stats';

const cpi = questions[0];
const before = Date.parse('2026-12-28T00:00:00Z');
const outcome = (id: string) => cpi.outcomes.find((o) => o.id === id)!;
const line = (id: string, side: Side, price: number | null, rules = false, now = before) =>
  check(cpi, outcome('above-3-3'), side, price, rules, now).find((l) => l.id === id)!;

describe('과거 기록', () => {
  it('기준선과 같은 발표치는 넘은 것으로 세지 않는다', () => {
    expect(rounded(3.34) > 3.3).toBe(false);
    expect(rounded(3.36) > 3.3).toBe(true);
  });

  it('추정치가 있는 달은 같은 시점의 오차를 쓴다', () => {
    const past = record('cpi', nowcastMonth, 3.3)!;
    const expected = misses('cpi').filter((m) => rounded(nowcast('cpi') + m.miss) > 3.3).length;
    expect(past).toEqual({ hits: expected, total: 36, method: 'misses' });
  });

  it('기준선이 높을수록 횟수가 늘지 않는다', () => {
    const hits = [3.0, 3.2, 3.3, 3.4, 3.5].map((v) => record('cpi', nowcastMonth, v)!.hits);
    expect(hits).toEqual([...hits].sort((a, b) => b - a));
  });

  it('추정치가 없는 달은 과거 변화를 쓰고, 너무 먼 달은 계산하지 않는다', () => {
    expect(record('cpi', '2027-01', 3.4)!.method).toBe('moves');
    expect(moves('cpi', 2).length).toBeGreaterThan(12);
    expect(record('cpi', '2027-12', 3.4)).toBeNull();
  });

  it('비어 있는 달을 0으로 채우지 않는다', () => {
    expect(actuals('cpi').some((p) => p.month === '2025-10')).toBe(false);
    expect(actuals('cpi').every((p) => p.value > 0)).toBe(true);
  });
});

describe('점검', () => {
  it('가격이 없으면 모름, 과거 기록보다 비싸면 주의', () => {
    expect(line('price', 'yes', null).status).toBe('unknown');
    expect(line('price', 'yes', 99).status).toBe('caution');
    expect(line('price', 'yes', 1).status).toBe('checked');
  });

  it('규칙은 직접 읽었다고 표시해야 확인됨', () => {
    expect(line('rules', 'yes', null).status).toBe('caution');
    expect(line('rules', 'yes', null, true).status).toBe('checked');
  });

  it('반대 근거에는 고른 쪽의 근거가 섞이지 않는다', () => {
    for (const side of ['yes', 'no'] as const)
      expect(line('against', side, null).facts.every((f) => f.favours !== side)).toBe(true);
  });

  it('발표가 가까우면 주의', () => {
    expect(line('next', 'yes', null).status).toBe('checked');
    const soon = Date.parse('2027-01-12T00:00:00Z');
    expect(line('next', 'yes', null, false, soon).status).toBe('caution');
  });

  it('모든 근거에 출처와 날짜가 있다', () => {
    for (const question of questions)
      for (const o of question.outcomes)
        for (const fact of facts(question, o)) {
          expect(fact.source).not.toBe('');
          expect(fact.date).toMatch(/^\d{4}-\d\d-\d\d$/);
        }
  });
});

describe('문구', () => {
  const files = import.meta.glob<string>(['./**/*.{ts,tsx}', '!./**/*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  const source = Object.values(files).join('\n');

  it('검사할 소스를 찾는다', () => {
    expect(Object.keys(files).length).toBeGreaterThan(8);
  });

  it('다른 서비스의 이름을 쓰지 않는다', () => {
    expect(source).not.toMatch(/kalshi|polymarket|칼시|폴리마켓/i);
  });

  it('사거나 팔라고 말하지 않는다', () => {
    expect(source).not.toMatch(/\b(buy|sell|bet)\b|매수|매도|베팅/i);
  });
});
