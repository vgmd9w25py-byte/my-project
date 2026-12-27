import { beforeEach, describe, expect, it, vi } from 'vitest';
import { markets } from './data/markets';
import { ko } from './ko';
import { setLang, t } from './i18n';
import { answer, cardHook, steps } from './research';
import type { Side } from './types';

const sides: Side[] = ['yes', 'no', 'unsure'];
const find = (id: string) => markets.find((market) => market.id === id)!;

beforeEach(() => vi.stubGlobal('document', { documentElement: {} }));

describe('verdicts', () => {
  // CPI 예시: 시장 43%, 추정 33~39%
  it('flags a price above our range for Yes, not for No', () => {
    expect(answer('price', find('cpi'), 'yes').verdict).toBe('caution');
    expect(answer('price', find('cpi'), 'no').verdict).toBe('checked');
  });

  it('flags a late entry only on the side the price moved towards', () => {
    expect(answer('late', find('cpi'), 'yes').verdict).toBe('caution');
    expect(answer('late', find('cpi'), 'no').verdict).toBe('checked');
  });

  it('shows evidence against the chosen side, and both sides when unsure', () => {
    const cpi = find('cpi');
    expect(answer('against', cpi, 'yes').evidence![0].items).toBe(cpi.opposes);
    expect(answer('against', cpi, 'no').evidence![0].items).toBe(cpi.supports);
    expect(answer('against', cpi, 'unsure').evidence).toHaveLength(2);
  });

  it('flags rules when the venues disagree on price', () => {
    expect(answer('rules', find('gdp'), 'yes').verdict).toBe('caution');
    expect(answer('rules', find('snow'), 'yes').verdict).toBe('checked');
  });
});

describe('copy', () => {
  const everyText = () =>
    markets.flatMap((market) => [
      cardHook(market).text,
      ...sides.flatMap((side) =>
        steps.flatMap((step) => {
          const { text, warning, reason } = answer(step.id, market, side);
          return [text, reason, ...(warning ? [warning] : [])];
        }),
      ),
    ]);

  it('has a Korean version of every answer', () => {
    setLang('ko');
    for (const text of everyText()) {
      expect(text).toMatch(/[가-힣]/);
      expect(text).not.toMatch(/\{\w+\}/);
    }
  });

  it('never tells people to buy or sell', () => {
    setLang('en');
    for (const text of [...everyText(), ...Object.keys(ko)]) {
      expect(text).not.toMatch(/\b(buy|sell)\b/i);
    }
  });

  it('has a Korean version of every literal passed to t()', async () => {
    const files = import.meta.glob('./**/*.{ts,tsx}', { query: '?raw', import: 'default' });
    setLang('en');
    for (const [path, load] of Object.entries(files)) {
      if (path.includes('.test.')) continue;
      const source = (await load()) as string;
      for (const [, key] of source.matchAll(/\bt\(\s*'([^']+)'/g)) {
        expect(ko, `${path}: ${t(key)}`).toHaveProperty([key]);
      }
    }
  });
});
