import { t } from '../i18n';
import { marketChance } from '../pricing';
import type { Market, Side } from '../types';

/** 거래소처럼 센트로 보여주지만 주문이 아니라 생각을 고르는 단계입니다. */
export function SidePicker({ market, onPick }: { market: Market; onPick: (side: Side) => void }) {
  const yes = marketChance(market);
  return (
    <div className="sides">
      <button className="side yes" onClick={() => onPick('yes')}>
        {t('Yes')} <b>{yes}¢</b>
      </button>
      <button className="side no" onClick={() => onPick('no')}>
        {t('No')} <b>{100 - yes}¢</b>
      </button>
      <button className="side unsure" onClick={() => onPick('unsure')}>
        {t('Not sure yet')}
      </button>
      <small>{t('Average market price. This isn’t an order.')}</small>
    </div>
  );
}
