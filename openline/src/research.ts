import { t } from './i18n';
import { marketChance, priceGap } from './pricing';
import type { Evidence, Market, Scenario, StepId } from './types';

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
  evidence?: Evidence[];
  scenarios?: Scenario[];
}

/** 추천 질문에 대한 답. 실제 AI를 연결할 때 바꿀 곳입니다. */
export function answer(id: StepId, market: Market, view: number): Answer {
  const chance = marketChance(market);
  const [low, high] = market.estimate;

  switch (id) {
    case 'price': {
      const position = chance > high ? 'above' : chance < low ? 'below' : 'inside';
      const gap = priceGap(market);
      const text = t(
        `The market says {p}%. Our range is {lo}–{hi}%, so the price sits ${position} it.`,
        { p: chance, lo: low, hi: high },
      );
      const gapNote =
        gap !== null && gap >= RULES_GAP
          ? t(
              ' The two venues are {g} points apart. Check that their rules match before comparing them.',
              { g: gap },
            )
          : '';
      return { text: text + gapNote, showScale: true };
    }
    case 'rules':
      return { text: t(market.rule.summary), warning: t(market.rule.trap) };
    case 'against': {
      const position = view === chance ? 'level with' : view > chance ? 'above' : 'below';
      return {
        text: t(
          `You’re at {v}%, ${position} the market. Here is the best evidence the other way.`,
          { v: view },
        ),
        evidence: view >= chance ? market.opposes : market.supports,
      };
    }
    case 'late': {
      const first = market.history[0];
      const last = market.history[market.history.length - 1];
      const verdict =
        Math.abs(last - first) >= BIG_MOVE
          ? 'Much of the news may already be in the price.'
          : 'It has barely moved, so little new information has been priced in.';
      return {
        text: t(`The price went from {a}% to {b}% over the period shown. ${verdict}`, {
          a: first,
          b: last,
        }),
      };
    }
    case 'scenario':
      return {
        text: t('Pick an event to see how our range would move.'),
        scenarios: market.scenarios,
      };
  }
}
