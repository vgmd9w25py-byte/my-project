import { describe, expect, it } from 'vitest';
import { check, facts, type Side } from './check';
import { advice, answer, asks, deskRange, forSide, range, trackRecord } from './desk';
import { topics, upcoming } from './upcoming';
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
    // 0% 이하는 2015년에만 실제로 있었습니다.
    expect(actuals('cpi').every((p) => p.value > 0 || p.month.startsWith('2015'))).toBe(true);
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

describe('섹터', () => {
  it('모든 섹터에 질문이 있고 주소가 겹치지 않는다', () => {
    const all = [...questions, ...upcoming];
    for (const [topic] of topics) expect(all.some((q) => q.topic === topic)).toBe(true);
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
  });
});

describe('문구', () => {
  const files = import.meta.glob<string>(['./**/*.{ts,tsx}', '!./**/*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  // 가격의 출처를 밝히는 이름은 venues.ts 한 곳에만 둡니다.
  const source = Object.entries(files)
    .filter(([name]) => name !== './venues.ts')
    .map(([, text]) => text)
    .join('\n');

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

describe('물가 담당', () => {
  it('확률 범위는 과거 비율을 감싸고 0~100 안에 있다', () => {
    for (const hits of [0, 13, 27, 36]) {
      const { low, high } = range({ hits, total: 36 });
      expect(low).toBeGreaterThanOrEqual(0);
      expect(high).toBeLessThanOrEqual(100);
      expect(low).toBeLessThanOrEqual((hits / 36) * 100);
      expect(high).toBeGreaterThanOrEqual((hits / 36) * 100);
    }
  });

  it('아니오의 범위는 예의 범위를 뒤집은 것이다', () => {
    expect(forSide({ low: 60, high: 80 }, 'no')).toEqual({ low: 20, high: 40 });
  });

  it('과거 성적이 동전 던지기와 단순 계산보다 낫다', () => {
    const past = trackRecord('cpi');
    expect(past.months).toBeGreaterThan(60);
    expect(past.score).toBeLessThan(0.25);
    expect(past.score).toBeLessThan(past.simple);
  });

  it('모든 질문에 모든 결과와 양쪽에서 답한다', () => {
    for (const o of cpi.outcomes)
      for (const side of ['yes', 'no'] as const)
        for (const ask of asks(cpi, side))
          expect(answer(ask.id, cpi, (o as { above: number }).above, side, 62).text).not.toMatch(
            /NaN|undefined|null/,
          );
  });

  it('시험하지 않은 질문에는 확률을 붙이지 않는다', () => {
    for (const q of questions.filter((q) => !q.desk))
      for (const o of q.outcomes) expect(deskRange(q, o)).toBeNull();
  });

  it('도움말은 어느 결과와 쪽에서도 판단과 먼저 볼 것을 말한다', () => {
    for (const o of cpi.outcomes)
      for (const side of ['yes', 'no'] as const) {
        const lines = check(cpi, o, side, 62, false, before);
        const view = advice(cpi, o, side, lines, false);
        expect(view.headline).toContain('%');
        expect(view.next).toContain('Rules');
      }
  });
});
