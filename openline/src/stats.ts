import data from './data/inflation.json';

export type Series = 'cpi' | 'core' | 'corePce';
export interface Point {
  month: string;
  value: number;
}

export const asOf = data.asOf;
const months = data.months;
const current = months[months.length - 1];
/** 추정치가 나오고 있는 달 */
export const nowcastMonth = current.month;

/** 비교에 쓰는 과거 개월 수 */
export const LOOKBACK = 36;

export const actuals = (series: Series): Point[] =>
  months.flatMap(({ month, actual }) =>
    actual[series] === null ? [] : [{ month, value: actual[series] }],
  );

/** 추정치와 발표치가 모두 있는 과거의 모든 달 */
export const history = (series: Series) =>
  months.flatMap(({ month, actual, nowcast }) => {
    const value = actual[series];
    return value === null || nowcast[series].length === 0
      ? []
      : [{ month, actual: value, nowcast: nowcast[series] }];
  });

export const latest = (series: Series) => actuals(series).at(-1)!;

/** 진행 중인 달의 날짜별 추정치 */
export const nowcasts = (series: Series) =>
  current.nowcast[series].map((value, i) => ({ day: current.days![i], value }));

export const nowcast = (series: Series) => current.nowcast[series].at(-1)!;

/** 공식 발표처럼 소수 첫째 자리로 맞춥니다. */
export const rounded = (value: number) => Number(value.toFixed(1));

/**
 * 과거 각 달에, 지금과 같은 횟수만큼 갱신됐던 시점의 추정치가 실제와 얼마나 달랐는지.
 * 그 시점 이후의 추정치는 쓰지 않습니다.
 */
export function misses(series: Series, update = current.nowcast[series].length - 1) {
  return months
    .flatMap(({ month, actual, nowcast }) => {
      const then = nowcast[series][update];
      const value = actual[series];
      return value === null || then === undefined ? [] : [{ month, miss: value - then }];
    })
    .slice(-LOOKBACK);
}

export const monthIndex = (month: string) => {
  const [year, m] = month.split('-').map(Number);
  return year * 12 + m;
};

/** 과거에 같은 개월 수 동안 얼마나 움직였는지 */
export function moves(series: Series, gap: number) {
  const points = actuals(series);
  const byMonth = new Map(points.map((p) => [monthIndex(p.month), p.value]));
  return points
    .flatMap(({ month, value }) => {
      const before = byMonth.get(monthIndex(month) - gap);
      return before === undefined ? [] : [value - before];
    })
    .slice(-LOOKBACK);
}

export interface Record {
  hits: number;
  total: number;
  /** misses: 추정치의 과거 오차 적용, moves: 최근 발표치에 과거 변화 적용 */
  method: 'misses' | 'moves';
}

/** 과거의 오차나 변화가 되풀이된다면 기준선을 넘었을 달의 수. 예측 확률이 아닙니다. */
export function record(series: Series, month: string, above: number): Record | null {
  const last = latest(series);
  const useNowcast = month === nowcastMonth;
  const gap = monthIndex(month) - monthIndex(last.month);
  if (!useNowcast && (gap < 1 || gap > 3)) return null;
  const base = useNowcast ? nowcast(series) : last.value;
  const shifts = useNowcast ? misses(series).map((m) => m.miss) : moves(series, gap);
  if (shifts.length < 12) return null;
  return {
    hits: shifts.filter((shift) => rounded(base + shift) > above).length,
    total: shifts.length,
    method: useNowcast ? 'misses' : 'moves',
  };
}
