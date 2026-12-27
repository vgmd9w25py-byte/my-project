import type { Line, Side } from './check';
import { date, t, tr } from './i18n';
import type { Outcome, Question } from './questions';
import {
  history,
  LOOKBACK,
  misses,
  nowcast,
  nowcasts,
  record,
  rounded,
  type Record as Past,
  type Series,
} from './stats';

export interface Range {
  low: number;
  high: number;
}

/** 표본이 36개뿐이라 확률을 숫자 하나가 아니라 80% 윌슨 구간(%)으로 말합니다. */
export function range({ hits, total }: Pick<Past, 'hits' | 'total'>): Range {
  const z = 1.2816;
  const p = hits / total;
  const scale = 1 + z ** 2 / total;
  const middle = (p + z ** 2 / (2 * total)) / scale;
  const half = (z * Math.sqrt((p * (1 - p)) / total + z ** 2 / (4 * total ** 2))) / scale;
  return { low: Math.round((middle - half) * 100), high: Math.round((middle + half) * 100) };
}

export const forSide = (yes: Range, side: Side): Range =>
  side === 'yes' ? yes : { low: 100 - yes.high, high: 100 - yes.low };

/** 결과의 '예' 확률 범위. 시험하지 않은 질문은 null입니다. */
export function deskRange(question: Question, outcome: Outcome): Range | null {
  if (!question.desk || !('above' in outcome)) return null;
  const past = record(question.series, question.month, outcome.above);
  return past && range(past);
}

export const rangeText = ({ low, high }: Range) => `${low}–${high}%`;

const point = (value: number) => value.toFixed(1);

/** 과거 오차를 오늘의 추정치에 적용했을 때 가장 자주 나오는 발표치 */
export function mostLikely(series: Series) {
  const counts = new Map<number, number>();
  for (const { miss } of misses(series)) {
    const print = rounded(nowcast(series) + miss);
    counts.set(print, (counts.get(print) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
}

export function opinion(question: Question) {
  const print = `${point(mostLikely(question.series))}%`;
  const leaning = question.outcomes.flatMap((outcome) => {
    const yes = deskRange(question, outcome);
    return yes ? [{ label: tr(outcome.label), yes }] : [];
  });
  // 가장 높은 '우세' 기준선만 말합니다. 그 아래 기준선은 당연히 우세합니다.
  const favoured = leaning.filter(({ yes }) => yes.low > 50).at(-1);
  return {
    headline: t(`${print} is the most likely print.`, `${print}로 발표될 가능성이 가장 커요.`),
    detail: favoured
      ? t(
          `“${favoured.label}” is favoured, at ${rangeText(favoured.yes)}.`,
          `‘${favoured.label}’가 ${rangeText(favoured.yes)}로 우세해요.`,
        )
      : t('No line is clearly favoured.', '뚜렷하게 우세한 기준선은 없어요.'),
  };
}

/** 추정치가 마지막으로 바뀐 날 */
export function lastChange(series: Series) {
  const all = nowcasts(series);
  for (let i = all.length - 1; i > 0; i--)
    if (all[i].value !== all[i - 1].value)
      return { day: all[i].day, from: all[i - 1].value, to: all[i].value };
  return null;
}

/** update번째 갱신 시점에서 본 발표치의 80% 범위 */
export function band(series: Series, update?: number, base = nowcast(series)) {
  const sorted = misses(series, update)
    .map(({ miss }) => miss)
    .sort((a, b) => a - b);
  const at = (share: number) => sorted[Math.round(share * (sorted.length - 1))];
  return { low: base + at(0.1), high: base + at(0.9) };
}

export interface Bucket {
  from: number;
  to: number;
  said: number;
  happened: number;
  count: number;
}

/** 이 갱신 횟수 전에는 직전 달의 공식 수치가 아직 발표되지 않았을 수 있습니다. */
const PREVIOUS_KNOWN = 10;
const WARM_UP = 60;
const LINES = [-0.2, -0.1, 0, 0.1];

/**
 * 과거 매달, 그때까지 공개된 자료만으로 같은 계산을 되풀이한 성적.
 * score와 simple은 브라이어 점수이고 낮을수록 좋습니다. simple은 직전 수치에 과거 변화를 더한 단순 계산입니다.
 */
export function trackRecord(series: Series) {
  const update = nowcasts(series).length - 1;
  const all = history(series).filter((m) => m.nowcast[update] !== undefined);
  const lag = update < PREVIOUS_KNOWN ? 1 : 0;
  const buckets: Bucket[] = [0, 20, 40, 60, 80].map((from) => ({
    from,
    to: from + 20,
    said: 0,
    happened: 0,
    count: 0,
  }));
  let score = 0;
  let simple = 0;
  let count = 0;
  for (let i = WARM_UP; i < all.length; i++) {
    const known = all.slice(i - lag - LOOKBACK - 1, i - lag);
    const last = known.at(-1)!;
    const errors = known.slice(1).map((m) => m.actual - m.nowcast[update]);
    const changes = known.slice(1).map((m, k) => m.actual - known[k].actual);
    const base = all[i].nowcast[update];
    for (const offset of LINES) {
      const line = rounded(rounded(base) + offset);
      const result = rounded(all[i].actual) > line ? 1 : 0;
      const share = (from: number, shifts: number[]) =>
        (shifts.filter((s) => rounded(from + s) > line).length + 1) / (shifts.length + 2);
      const said = share(base, errors);
      score += (said - result) ** 2;
      simple += (share(last.actual, changes) - result) ** 2;
      count++;
      const bucket = buckets[Math.min(4, Math.floor(said * 5))];
      bucket.said += said;
      bucket.happened += result;
      bucket.count++;
    }
  }
  return {
    months: all.length - WARM_UP,
    since: all[WARM_UP].month,
    score: score / count,
    simple: simple / count,
    buckets: buckets.map((b) => ({
      ...b,
      said: (b.said / b.count) * 100,
      happened: (b.happened / b.count) * 100,
    })),
  };
}

export type AskId = 'worth' | 'exact' | 'late' | 'losses' | 'movement' | 'flip';

export interface Ask {
  id: AskId;
  line: 'price' | 'rules' | 'against' | 'timing' | 'next';
  /** 베타에서는 모두 열려 있습니다. */
  tier: 'free' | 'premium';
  text: string;
}

export function asks(question: Question, side: Side): Ask[] {
  if (!question.desk) return [];
  const pick = side === 'yes' ? t('Yes', '예') : t('No', '아니오');
  return [
    {
      id: 'worth',
      line: 'price',
      tier: 'free',
      text: t('What price is too high for my side?', '몇 센트부터 비싼 거야?'),
    },
    {
      id: 'exact',
      line: 'rules',
      tier: 'free',
      text: t('What if it lands exactly on the line?', '기준선과 똑같이 나오면?'),
    },
    {
      id: 'late',
      line: 'rules',
      tier: 'free',
      text: t('What if the release is late?', '발표가 늦어지면?'),
    },
    {
      id: 'losses',
      line: 'against',
      tier: 'premium',
      text: t(`When would ${pick} have been wrong?`, `‘${pick}’가 틀렸을 때는 언제야?`),
    },
    {
      id: 'movement',
      line: 'timing',
      tier: 'premium',
      text: t('How much can the estimate still move?', '추정치가 얼마나 더 움직일 수 있어?'),
    },
    {
      id: 'flip',
      line: 'next',
      tier: 'premium',
      text: t('What would change your view?', '뭐가 나오면 의견이 바뀌어?'),
    },
  ];
}

export interface Answer {
  text: string;
  scale?: { range: Range; price: number | null };
  rows?: { month: string; estimate: number; actual: number }[];
}

/** 저장된 자료로 계산한 답. 자료에 없으면 없다고 말합니다. */
export function answer(
  id: AskId,
  question: Question,
  line: number,
  side: Side,
  price: number | null,
): Answer {
  const { series } = question;
  const past = record(series, question.month, line)!;
  const mine = forSide(range(past), side);
  const base = nowcast(series);
  const all = misses(series);
  const lineText = `${point(line)}%`;

  if (id === 'worth')
    return {
      text: t(
        `Above ${mine.high}¢ costs more than our whole range supports. Between ${mine.low}¢ and ${mine.high}¢ we can’t tell. Fees come on top.`,
        `${mine.high}¢보다 비싸면 저희 계산 범위를 모두 넘는 가격이에요. ${mine.low}~${mine.high}¢ 사이는 판단하기 어려워요. 수수료는 따로예요.`,
      ),
      scale: { range: mine, price },
    };

  if (id === 'exact') {
    const exact = all.filter(({ miss }) => rounded(base + miss) === line).length;
    return {
      text: t(
        `${lineText} is not above ${lineText}, so that would be No. Repeating past misses from today’s estimate lands exactly there in ${exact} of ${all.length} months.`,
        `${lineText}는 ${lineText} 초과가 아니라서 ‘아니오’가 돼요. 과거 오차가 되풀이되면 ${all.length}개월 중 ${exact}개월이 정확히 이 값이에요.`,
      ),
    };
  }

  if (id === 'late')
    return {
      text: t(
        'That isn’t in our data. Contracts handle it differently: some wait, others settle on a substitute figure. Look for the delayed-release clause in yours.',
        '저희 자료에는 없어요. 기다리는 계약도 있고 다른 수치로 정하는 계약도 있어요. 내 계약에서 발표 지연 조항을 찾아보세요.',
      ),
    };

  if (id === 'losses') {
    const lost = all.filter(({ miss }) => rounded(base + miss) > line !== (side === 'yes'));
    const update = nowcasts(series).length - 1;
    const months = new Map(history(series).map((m) => [m.month, m]));
    return {
      text: lost.length
        ? t(
            `If one of these ${lost.length} misses repeated this month, you’d be wrong. Most recent first:`,
            `이번 달에 이 ${lost.length}번의 오차 중 하나가 되풀이되면 틀려요. 최근 순서예요.`,
          )
        : t(
            `None of the last ${all.length} misses would have been large enough. A bigger one can still happen.`,
            `최근 ${all.length}번의 오차 중에는 없어요. 더 큰 오차가 나올 수는 있어요.`,
          ),
      rows: lost
        .slice(-4)
        .reverse()
        .map(({ month }) => {
          const m = months.get(month)!;
          return { month, estimate: m.nowcast[update], actual: m.actual };
        }),
    };
  }

  if (id === 'movement') {
    const update = nowcasts(series).length - 1;
    const later = history(series)
      .filter((m) => m.nowcast[update] !== undefined)
      .slice(-LOOKBACK)
      .map((m) => Math.abs(m.nowcast.at(-1)! - m.nowcast[update]))
      .sort((a, b) => a - b);
    const typical = later[Math.floor(later.length / 2)];
    return {
      text: t(
        `From this stage to the release, it usually ${typical < 0.005 ? 'barely moved' : `moved about ${typical.toFixed(2)} points`}. The largest move in the last ${later.length} months was ${later.at(-1)!.toFixed(2)}.`,
        `이 시점부터 발표까지 ${typical < 0.005 ? '보통은 거의 움직이지 않았어요' : `보통 ${typical.toFixed(2)}%p 움직였어요`}. 최근 ${later.length}개월 중 가장 크게는 ${later.at(-1)!.toFixed(2)}%p였어요.`,
      ),
    };
  }

  // 추정치가 얼마가 되면 우세한 쪽이 뒤집히는지 0.01%p씩 옮겨 가며 찾습니다.
  const leansYes = past.hits * 2 > past.total;
  const flips = (value: number) =>
    all.filter(({ miss }) => rounded(value + miss) > line).length * 2 > all.length !== leansYes;
  let turning: number | null = null;
  for (let step = 1; step <= 100 && turning === null; step++) {
    const value = base + (leansYes ? -step : step) / 100;
    if (flips(value)) turning = value;
  }
  return {
    text:
      turning === null
        ? t(
            'No realistic change in the estimate would flip it.',
            '현실적인 추정치 변화로는 뒤집히지 않아요.',
          )
        : t(
            `The estimate ${leansYes ? 'falling' : 'rising'} to about ${turning.toFixed(2)}%. It is ${base.toFixed(2)}% now, and past that point “Above ${lineText}” would ${leansYes ? 'stop being' : 'become'} favoured.`,
            `추정치가 약 ${turning.toFixed(2)}%로 ${leansYes ? '내려가면' : '올라가면'}요. 지금은 ${base.toFixed(2)}%이고, 그 선을 지나면 ‘${lineText} 초과’가 ${leansYes ? '더는 우세하지 않아요' : '우세해져요'}.`,
          ),
  };
}

export const changeText = (series: Series, month: string) => {
  const change = lastChange(series);
  return change
    ? t(
        `Estimate last moved ${date(`${month.slice(0, 4)}-${change.day.replace('/', '-')}`)}, from ${change.from.toFixed(2)}% to ${change.to.toFixed(2)}%`,
        `추정치는 ${date(`${month.slice(0, 4)}-${change.day.replace('/', '-')}`)}에 ${change.from.toFixed(2)}%에서 ${change.to.toFixed(2)}%로 바뀌었어요`,
      )
    : t('The estimate hasn’t moved yet', '추정치가 아직 바뀌지 않았어요');
};

/** 점검 결과를 담당의 두 문장으로: 지금 판단과 먼저 볼 것. 사고팔라고 하지 않습니다. */
export function advice(
  question: Question,
  outcome: Outcome,
  side: Side,
  lines: Line[],
  holding: boolean,
) {
  const mine = forSide(deskRange(question, outcome)!, side);
  const pick = side === 'yes' ? t('Yes', '예') : t('No', '아니오');
  const at = rangeText(mine);
  const first = lines.filter((line) => line.status === 'caution').map((line) => line.label);
  return {
    headline:
      mine.low > 50
        ? holding
          ? t(`The data still favours ${pick}, at ${at}.`, `지금도 ‘${pick}’가 ${at}로 우세해요.`)
          : t(`The data favours ${pick}, at ${at}.`, `‘${pick}’가 ${at}로 우세해요.`)
        : mine.high < 50
          ? t(
              `The data leans against ${pick}, at ${at}.`,
              `자료는 ‘${pick}’의 반대쪽이에요. 가능성은 ${at}예요.`,
            )
          : t(`It’s close: ${pick} is at ${at}.`, `팽팽해요. ‘${pick}’는 ${at}예요.`),
    next: first.length
      ? t(`Look at these first: ${first.join(', ')}.`, `먼저 볼 것: ${first.join(', ')}`)
      : t('Nothing else stands out.', '그 밖에 걸리는 점은 없어요.'),
  };
}
