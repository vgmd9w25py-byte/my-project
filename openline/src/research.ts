import { t } from './i18n';
import { marketChance, priceGap } from './pricing';
import type { Evidence, Market, Scenario, Side, StepId, Verdict } from './types';

/** 가격이 이만큼(%p) 움직였으면 '이미 늦었나'를 묻습니다. */
const BIG_MOVE = 8;
/** 거래소 가격이 이만큼(¢) 다르면 규칙 차이를 의심합니다. */
const RULES_GAP = 3;

/** nudge는 이 점검이 다음 추천일 때 보여주는 말입니다. */
export const steps: { id: StepId; ask: string; label: string; nudge: string }[] = [
  {
    id: 'price',
    ask: 'Is this price fair?',
    label: 'Price',
    nudge: 'A number means little without a price to compare it with. Shall we check that?',
  },
  {
    id: 'rules',
    ask: 'How exactly does this settle?',
    label: 'Rules',
    nudge:
      'You can be right about the event and still lose on the wording. Want to see how it settles?',
  },
  {
    id: 'against',
    ask: 'What’s the case against my view?',
    label: 'Counter-case',
    nudge: 'It’s easy to collect reasons you’re right. Want to see the best reason you’re not?',
  },
  {
    id: 'late',
    ask: 'Am I too late?',
    label: 'Timing',
    nudge: 'A good view at a late price can still be a poor one. Shall we check the timing?',
  },
  {
    id: 'scenario',
    ask: 'What would change the odds?',
    label: 'Scenarios',
    nudge: 'Last one: want to see which events would change these odds?',
  },
];

/** 카드에 띄울 질문 하나를 고릅니다. 누르면 해당 점검부터 시작합니다. */
export function cardHook(market: Market): { id: StepId; text: string } {
  const chance = marketChance(market);
  const gap = priceGap(market);
  const move = chance - market.history[0];
  const [low, high] = market.estimate;

  if (chance > high) return { id: 'price', text: t('Is {p}% too high?', { p: chance }) };
  if (chance < low) return { id: 'price', text: t('Is {p}% too low?', { p: chance }) };
  if (Math.abs(move) >= BIG_MOVE) {
    const text =
      move > 0 ? 'Already up {d} points. Too late?' : 'Already down {d} points. Too late?';
    return { id: 'late', text: t(text, { d: Math.abs(move) }) };
  }
  if (gap !== null && gap >= RULES_GAP) {
    return { id: 'rules', text: t('Prices differ by {g}¢. Same rules?', { g: gap }) };
  }
  return { id: 'against', text: t('What could prove you wrong?') };
}

export interface Answer {
  text: string;
  warning?: string;
  showScale?: boolean;
  evidence?: { title?: string; items: Evidence[] }[];
  scenarios?: Scenario[];
  verdict: Verdict;
  /** 확인됨 또는 주의로 표시한 이유. 마지막 요약에도 나옵니다. */
  reason: string;
}

/** 반대 근거가 이만큼 있으면 주의로 표시합니다. */
const STRONG_COUNTER_CASE = 2;

const judge = (caution: boolean, whenCaution: string, whenChecked: string) => ({
  verdict: (caution ? 'caution' : 'checked') as Verdict,
  reason: t(caution ? whenCaution : whenChecked),
});

/**
 * 추천 질문에 대한 답과 판정. 실제 AI를 연결할 때 바꿀 곳입니다.
 * 판정은 점검 결과일 뿐이며, 사거나 팔라는 말을 넣지 않습니다.
 */
export function answer(id: StepId, market: Market, side: Side): Answer {
  const chance = marketChance(market);
  const gap = priceGap(market);
  const venuesDiffer = gap !== null && gap >= RULES_GAP;
  const [low, high] = market.estimate;

  switch (id) {
    case 'price': {
      const values = { p: chance, lo: low, hi: high };
      const text =
        chance > high
          ? t('The market says {p}%. Our range is {lo}–{hi}%, so the price sits above it.', values)
          : chance < low
            ? t(
                'The market says {p}%. Our range is {lo}–{hi}%, so the price sits below it.',
                values,
              )
            : t(
                'The market says {p}%. Our range is {lo}–{hi}%, so the price sits inside it.',
                values,
              );
      const gapNote = venuesDiffer
        ? t(
            ' The two venues are {g} points apart. Check that their rules match before comparing them.',
            { g: gap },
          )
        : '';
      const yesCostsMore = chance > high;
      const noCostsMore = chance < low;
      const caution =
        side === 'yes' ? yesCostsMore : side === 'no' ? noCostsMore : yesCostsMore || noCostsMore;
      return {
        text: text + gapNote,
        showScale: true,
        ...judge(
          caution,
          side === 'unsure'
            ? 'The price is outside our range'
            : 'Your side costs more than our range suggests',
          side === 'unsure'
            ? 'The price is inside our range'
            : 'Your side doesn’t cost more than our range suggests',
        ),
      };
    }
    case 'rules':
      return {
        text: t(market.rule.summary),
        warning: t(market.rule.trap),
        ...judge(
          venuesDiffer,
          'The venues disagree on price, so compare their wording',
          'No sign that the venues read the rules differently',
        ),
      };
    case 'against': {
      if (side === 'unsure') {
        return {
          text: t('You haven’t picked a side, so here is the best evidence for each.'),
          evidence: [
            { title: t('For Yes'), items: market.supports },
            { title: t('For No'), items: market.opposes },
          ],
          ...judge(false, '', 'You’ve seen the case for both sides'),
        };
      }
      const items = side === 'yes' ? market.opposes : market.supports;
      return {
        text:
          side === 'yes'
            ? t('You lean Yes. Here is the best evidence the other way.')
            : t('You lean No. Here is the best evidence the other way.'),
        evidence: [{ items }],
        ...judge(
          items.length >= STRONG_COUNTER_CASE,
          'More than one source points the other way',
          'Only one source points the other way',
        ),
      };
    }
    case 'late': {
      const first = market.history[0];
      const last = market.history[market.history.length - 1];
      const move = last - first;
      const big = Math.abs(move) >= BIG_MOVE;
      const towardsSide = side === 'unsure' || (side === 'yes' ? move > 0 : move < 0);
      const values = { a: first, b: last };
      return {
        text: big
          ? t(
              'The price went from {a}% to {b}% over the period shown. Much of the news may already be in the price.',
              values,
            )
          : t(
              'The price went from {a}% to {b}% over the period shown. It has barely moved, so little new information has been priced in.',
              values,
            ),
        ...judge(
          big && towardsSide,
          side === 'unsure'
            ? 'The price has already moved a lot'
            : 'The price already moved your way',
          side === 'unsure' ? 'The price has barely moved' : 'The price hasn’t run ahead of you',
        ),
      };
    }
    case 'scenario': {
      const middle = (low + high) / 2;
      const gapTo = (shift: number) => Math.sign(middle + shift - chance);
      const flips = market.scenarios.some(({ delta }) => gapTo(delta) !== gapTo(0));
      return {
        text: t('Pick an event to see how our range would move.'),
        scenarios: market.scenarios,
        ...judge(
          flips,
          'One event could flip how the price compares with our range',
          'No single event here flips how the price compares with our range',
        ),
      };
    }
  }
}
