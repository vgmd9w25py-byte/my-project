import { t } from '../i18n';
import { clampChance, marketChance } from '../pricing';
import type { Market } from '../types';

interface Props {
  market: Market;
  /** 내 예상(%). 적지 않았으면 표시하지 않습니다. */
  view?: number;
  /** 시나리오를 골랐을 때 범위가 움직이는 폭(%p) */
  shift?: number;
}

/** 시장 가격, 추정 범위, 내 예상을 한 줄에 비교합니다. */
export function Scale({ market, view, shift = 0 }: Props) {
  const low = clampChance(market.estimate[0] + shift);
  const high = clampChance(market.estimate[1] + shift);
  const chance = marketChance(market);
  const marketLabel = t('Market {n}%', { n: chance });
  const rangeLabel = t('Our range {lo}–{hi}%', { lo: low, hi: high });
  const viewLabel = view === undefined ? null : t('You {n}%', { n: view });

  return (
    <div className="scale">
      <div
        className="track"
        role="img"
        aria-label={[marketLabel, rangeLabel, viewLabel].filter(Boolean).join(', ')}
      >
        <i className="range" style={{ left: `${low}%`, width: `${high - low}%` }} />
        <i className="pin market" style={{ left: `${chance}%` }} />
        {viewLabel && <i className="pin you" style={{ left: `${view}%` }} />}
      </div>
      <ul>
        <li className="k-market">{marketLabel}</li>
        <li className="k-range">{rangeLabel}</li>
        {viewLabel && <li className="k-you">{viewLabel}</li>}
      </ul>
    </div>
  );
}
