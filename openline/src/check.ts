import { deskRange, forSide, rangeText } from './desk';
import { date, t, tr } from './i18n';
import type { Outcome, Question } from './questions';
import {
  actuals,
  asOf,
  latest,
  misses,
  nowcast,
  nowcastMonth,
  nowcasts,
  record,
  rounded,
  type Series,
} from './stats';

export type Side = 'yes' | 'no';
export type Status = 'checked' | 'caution' | 'unknown';
export type LineId = 'price' | 'rules' | 'against' | 'timing' | 'next';

export interface Fact {
  /** 카드에 쓰는 이름과 숫자 */
  name: string;
  figure: string;
  text: string;
  /** 어느 쪽에 유리한 사실인지 */
  favours: Side;
  source: string;
  /** 자료 기준일 */
  date: string;
}

export interface Line {
  id: LineId;
  label: string;
  status: Status;
  /** 요약 한 줄 */
  summary: string;
  /** 대화를 열었을 때의 첫 답 */
  detail: string;
  facts: Fact[];
}

export const SOURCE_URL = 'https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting';
const nowcastSource = () => t('Cleveland Fed inflation nowcast', '클리블랜드 연은 물가 추정치');
const printSource = () =>
  t('Official release, via Cleveland Fed', '공식 발표치 (클리블랜드 연은 제공)');

export const pct = (value: number, digits = 1) => `${value.toFixed(digits)}%`;
/** 가격이 과거 비율보다 이만큼(%p) 비싸면 주의 */
const PRICE_MARGIN = 5;
/** 최근 다섯 번의 갱신에서 이만큼(%p) 움직였으면 주의 */
const BIG_SHIFT = 0.1;
/** 발표까지 이 일수 이하로 남았으면 주의 */
const SOON_DAYS = 3;

const recentShift = (question: Question) => {
  const values = nowcasts(question.series).map((n) => n.value);
  return values.at(-1)! - values.at(-6)!;
};

const signed = (value: number, digits: number) =>
  `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(digits)}${t(' pts', '%p')}`;

/** 저장된 자료에서 계산한 사실들. 자료에 없는 말은 만들지 않습니다. */
export function facts(question: Question, outcome: Outcome): Fact[] {
  const last = latest(question.series);
  if ('above' in outcome) {
    const side = (value: number): Side => (rounded(value) > outcome.above ? 'yes' : 'no');
    const list: Fact[] = [];
    if (question.month === nowcastMonth) {
      const now = nowcast(question.series);
      const shift = recentShift(question);
      const lastMiss = misses(question.series).at(-1)!;
      list.push(
        {
          name: t(`Estimate for ${date(question.month)}`, `${date(question.month)} 추정치`),
          figure: pct(now, 2),
          text: t(
            `The estimate for ${date(question.month)} stands at ${pct(now, 2)}.`,
            `${date(question.month)} 추정치는 ${pct(now, 2)}예요.`,
          ),
          favours: side(now),
          source: nowcastSource(),
          date: asOf,
        },
        {
          name: t('Last five updates', '최근 갱신 5번의 변화'),
          figure: signed(shift, 2),
          text: t(
            `The estimate has ${shift < 0 ? 'fallen' : 'risen'} ${Math.abs(shift).toFixed(2)} points over its last five updates.`,
            `추정치가 최근 다섯 번의 갱신 동안 ${Math.abs(shift).toFixed(2)}%p ${shift < 0 ? '내렸어요' : '올랐어요'}.`,
          ),
          favours: shift < 0 ? 'no' : 'yes',
          source: nowcastSource(),
          date: asOf,
        },
        {
          name: t(
            `${date(lastMiss.month)} release vs estimate`,
            `${date(lastMiss.month)} 발표와 추정의 차이`,
          ),
          figure: signed(lastMiss.miss, 2),
          text: t(
            `${date(lastMiss.month)} came in ${Math.abs(lastMiss.miss).toFixed(2)} points ${lastMiss.miss < 0 ? 'below' : 'above'} the estimate at this same stage.`,
            `${date(lastMiss.month)} 발표치는 같은 시점의 추정치보다 ${Math.abs(lastMiss.miss).toFixed(2)}%p ${lastMiss.miss < 0 ? '낮았어요' : '높았어요'}.`,
          ),
          favours: lastMiss.miss < 0 ? 'no' : 'yes',
          source: nowcastSource(),
          date: asOf,
        },
      );
    }
    list.push({
      name: t(`Official, ${date(last.month)}`, `${date(last.month)} 공식 수치`),
      figure: pct(last.value),
      text: t(
        `The latest official figure is ${pct(last.value)}, for ${date(last.month)}.`,
        `가장 최근 공식 수치는 ${date(last.month)} ${pct(last.value)}예요.`,
      ),
      favours: side(last.value),
      source: printSource(),
      date: asOf,
    });
    if (question.month !== nowcastMonth) {
      const now = nowcast(question.series);
      list.push({
        name: t(`Estimate for ${date(nowcastMonth)}`, `${date(nowcastMonth)} 추정치`),
        figure: pct(now, 2),
        text: t(
          `The month before, ${date(nowcastMonth)}, is tracking at ${pct(now, 2)}.`,
          `바로 앞 달인 ${date(nowcastMonth)} 추정치는 ${pct(now, 2)}예요.`,
        ),
        favours: side(now),
        source: nowcastSource(),
        date: asOf,
      });
    }
    return list;
  }

  const points = actuals('corePce');
  const before = points.at(-4)!;
  const rising = last.value > before.value;
  const cpiNow = nowcast('cpi');
  const cpiLast = latest('cpi');
  const cooling = cpiNow < cpiLast.value;
  // 물가가 높거나 오르면 인상에, 식으면 동결과 인하에 유리한 사실로 봅니다.
  const hot: Side = outcome.move === 'hike' ? 'yes' : 'no';
  const cool: Side = outcome.move === 'hike' ? 'no' : 'yes';
  return [
    {
      name: t(`Core PCE, ${date(last.month)}`, `${date(last.month)} 근원 PCE`),
      figure: pct(last.value),
      text: t(
        `Core PCE inflation is ${pct(last.value)} for ${date(last.month)}. The Fed’s goal for overall inflation is 2%.`,
        `근원 PCE 물가 상승률은 ${date(last.month)} ${pct(last.value)}예요. 연준의 전체 물가 목표는 2%예요.`,
      ),
      favours: last.value > 2 ? hot : cool,
      source: printSource(),
      date: asOf,
    },
    {
      name: t(`Core PCE since ${date(before.month)}`, `${date(before.month)} 이후 근원 PCE 변화`),
      figure: signed(last.value - before.value, 1),
      text: t(
        `It has ${rising ? 'risen' : 'fallen'} from ${pct(before.value)} in ${date(before.month)}.`,
        `${date(before.month)} ${pct(before.value)}에서 ${rising ? '올랐어요' : '내렸어요'}.`,
      ),
      favours: rising ? hot : cool,
      source: printSource(),
      date: asOf,
    },
    {
      name: t(`Inflation estimate, ${date(nowcastMonth)}`, `${date(nowcastMonth)} 물가 추정치`),
      figure: pct(cpiNow, 2),
      text: t(
        `Consumer inflation is tracking at ${pct(cpiNow, 2)} for ${date(nowcastMonth)}, ${cooling ? 'down' : 'up'} from ${pct(cpiLast.value)}.`,
        `소비자물가 상승률의 ${date(nowcastMonth)} 추정치는 ${pct(cpiNow, 2)}로, 직전 ${pct(cpiLast.value)}보다 ${cooling ? '낮아요' : '높아요'}.`,
      ),
      favours: cooling ? cool : hot,
      source: nowcastSource(),
      date: asOf,
    },
  ];
}

export const seriesName = (series: Series) =>
  series === 'cpi'
    ? t('Inflation', '물가 상승률')
    : series === 'core'
      ? t('Core inflation', '근원물가 상승률')
      : t('Core PCE inflation', '근원 PCE 물가 상승률');

export const daysLeft = (question: { at: string }, now = Date.now()) =>
  Math.ceil((Date.parse(question.at) - now) / 864e5);

export function releaseText(question: { at: string }, now = Date.now()) {
  const days = daysLeft(question, now);
  if (days <= 0) return t('Result due', '결과 발표됨');
  return days === 1 ? t('1 day left', '1일 남음') : t(`${days} days left`, `${days}일 남음`);
}

export function outcomeRecord(question: Question, outcome: Outcome) {
  return 'above' in outcome ? record(question.series, question.month, outcome.above) : null;
}

/** 거래 전에 볼 다섯 줄. 점검 결과만 말하고 사거나 팔라고 하지 않습니다. */
export function check(
  question: Question,
  outcome: Outcome,
  side: Side,
  /** 이용자가 보고 있는 가격(센트) */
  price: number | null,
  rulesRead: boolean,
  now = Date.now(),
): Line[] {
  const all = facts(question, outcome);
  const against = all.filter((fact) => fact.favours !== side);
  const past = outcomeRecord(question, outcome);
  const hits = past && (side === 'yes' ? past.hits : past.total - past.hits);
  const share = past && Math.round((hits! / past.total) * 100);
  const days = daysLeft(question, now);
  const name = tr(outcome.label);
  const pick = side === 'yes' ? t('Yes', '예') : t('No', '아니오');

  const method = past
    ? past.method === 'misses'
      ? t(
          `We take today’s estimate and apply how far it was off at this same stage in each of the last ${past.total} months.`,
          `오늘의 추정치에 최근 ${past.total}개월의 같은 시점 오차를 하나씩 적용해 본 결과예요.`,
        )
      : t(
          `There is no estimate for this month yet, so we take the latest official figure and apply each past move over the same number of months.`,
          `이 달의 추정치는 아직 없어서, 최근 공식 수치에 과거 같은 기간의 변화를 하나씩 적용해 본 결과예요.`,
        )
    : '';
  const pastText = past
    ? t(
        `${hits} of ${past.total} past months would have landed on ${pick}`,
        `과거 ${past.total}개월 중 ${hits}개월이 ‘${pick}’였을 거예요`,
      )
    : t('We have no past record to compare this with', '비교할 과거 기록이 없어요');

  const yes = deskRange(question, outcome);
  const mine = yes && forSide(yes, side);
  const deskLine = (range: NonNullable<typeof mine>, paid: number): Omit<Line, 'id' | 'label'> => ({
    status: paid < range.low ? 'checked' : 'caution',
    summary:
      paid < range.low
        ? t(
            `${paid}¢ is below our ${rangeText(range)}`,
            `${paid}¢는 저희 범위 ${rangeText(range)}보다 낮아요`,
          )
        : paid <= range.high
          ? t(
              `${paid}¢ is inside our ${rangeText(range)}`,
              `${paid}¢는 저희 범위 ${rangeText(range)} 안이에요`,
            )
          : t(
              `${paid}¢ is above our ${rangeText(range)}`,
              `${paid}¢는 저희 범위 ${rangeText(range)}보다 높아요`,
            ),
    detail:
      t(
        `At ${paid}¢, ${pick} has to happen more than ${paid} times in 100 to break even, before fees. `,
        `${paid}¢라면 ‘${pick}’가 100번 중 ${paid}번보다 많이 맞아야 본전이에요(수수료 제외). `,
      ) + `${pastText}. ${method}`,
    facts: [],
  });

  const priceLine: Omit<Line, 'id' | 'label'> =
    mine && price !== null
      ? deskLine(mine, price)
      : price === null
        ? {
            status: 'unknown',
            summary: t('Enter the price you see to check it', '보고 있는 가격을 넣으면 점검해요'),
            detail: `${pastText}. ${method}`,
            facts: [],
          }
        : {
            status:
              share === null ? 'unknown' : price > share + PRICE_MARGIN ? 'caution' : 'checked',
            summary:
              share === null
                ? t(
                    `Breaks even at ${price}%. We don’t know how often this happens`,
                    `${price}% 넘게 맞아야 본전이에요. 실제 빈도는 몰라요`,
                  )
                : t(
                    `Breaks even at ${price}%. Past record: ${hits} of ${past!.total}`,
                    `${price}% 넘게 맞아야 본전이에요. 과거 기록은 ${past!.total}번 중 ${hits}번`,
                  ),
            detail:
              t(
                `At ${price}¢, ${pick} has to happen more than ${price} times in 100 to break even, before fees. `,
                `${price}¢라면 ‘${pick}’가 100번 중 ${price}번보다 많이 맞아야 본전이에요(수수료 제외). `,
              ) +
              `${pastText}. ${method}${past ? t(' This is a record, not a forecast.', ' 과거 기록이며 예측이 아니에요.') : ''}`,
            facts: [],
          };

  const level = 'above' in outcome;
  const tracked = level && question.month === nowcastMonth;
  const shift = level ? recentShift(question) : 0;
  const shiftedYourWay = Math.abs(shift) >= BIG_SHIFT && shift > 0 === (side === 'yes');

  const when = date(question.at.slice(0, 10));
  return [
    { id: 'price', label: t('Price', '가격'), ...priceLine },
    {
      id: 'rules',
      label: t('Rules', '규칙'),
      status: rulesRead ? 'checked' : 'caution',
      summary: rulesRead
        ? t('You checked your contract’s wording', '계약 문구를 직접 확인했어요')
        : level
          ? t('A print exactly on the line isn’t above it', '기준선과 똑같으면 ‘초과’가 아니에요')
          : t('Moves between meetings may not count', '회의 사이의 변경은 인정 안 될 수 있어요'),
      detail: `${tr(question.settles)} ${tr(question.trap)}`,
      facts: [],
    },
    {
      id: 'against',
      label: t('Other side', '반대 근거'),
      status: against.length * 2 >= all.length ? 'caution' : 'checked',
      summary: against.length
        ? t(
            `${against.length} of ${all.length} facts point the other way`,
            `사실 ${all.length}개 중 ${against.length}개가 반대쪽이에요`,
          )
        : t('Nothing in our sources points the other way', '저희 자료에는 반대쪽 근거가 없어요'),
      detail: against.length
        ? t(
            `These point away from ${pick} on “${name}”:`,
            `‘${name}’의 ‘${pick}’와 반대쪽인 사실이에요.`,
          )
        : t(
            'That doesn’t mean there isn’t any. We only read the sources listed here.',
            '반대 근거가 전혀 없다는 뜻은 아니에요. 여기 적힌 자료만 확인했어요.',
          ),
      facts: against,
    },
    {
      id: 'timing',
      label: t('Timing', '타이밍'),
      status: !tracked ? 'unknown' : shiftedYourWay ? 'caution' : 'checked',
      summary: !tracked
        ? t('We have no daily estimate for this yet', '아직 날짜별 추정치가 없어요')
        : shiftedYourWay
          ? t('The data already moved your way', '자료가 이미 고른 쪽으로 움직였어요')
          : t('The data hasn’t run ahead of you', '자료가 고른 쪽으로 앞서가지 않았어요'),
      detail: tracked
        ? t(
            `The estimate moved ${shift > 0 ? '+' : '−'}${Math.abs(shift).toFixed(2)} points over its last five updates. We don’t track market prices, so compare that with how far the price has moved.`,
            `최근 다섯 번의 갱신 동안 추정치가 ${shift > 0 ? '+' : '−'}${Math.abs(shift).toFixed(2)}%p 움직였어요. 저희는 시장 가격을 추적하지 않으니, 가격이 얼마나 움직였는지와 직접 비교해 보세요.`,
          )
        : t(
            'We don’t have daily data for this question, so we can’t say whether you’re early or late.',
            '이 질문은 날짜별 자료가 없어서 이른지 늦은지 말할 수 없어요.',
          ),
      facts: tracked ? all.filter((fact) => fact.source === nowcastSource()).slice(1, 2) : [],
    },
    {
      id: 'next',
      label: t('What’s next', '다음 일정'),
      status: days <= SOON_DAYS ? 'caution' : 'checked',
      summary:
        days <= 0
          ? t(`The result was due ${when}`, `${when}에 결과가 나왔어요`)
          : t(`Decided ${when}, in ${days} days`, `${when}에 정해져요. ${days}일 남았어요`),
      detail:
        days <= 0
          ? t('Check the official release for the result.', '공식 발표에서 결과를 확인하세요.')
          : t(
              `The result is due ${when}. The estimate is updated on business days until then, so this check can change.`,
              `결과는 ${when}에 나와요. 그때까지 추정치가 영업일마다 갱신되니 점검 결과도 바뀔 수 있어요.`,
            ),
      facts: [],
    },
  ];
}
