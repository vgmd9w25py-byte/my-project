import { venues } from '../data/markets';
import { t } from '../i18n';
import { marketChance, priceGap } from '../pricing';
import { cardHook } from '../research';
import type { Market, StepId } from '../types';
import { Sparkline } from './Sparkline';

interface Props {
  market: Market;
  tracked: boolean;
  onOpen: (start?: StepId) => void;
  onTrack: () => void;
}

export function MarketCard({ market, tracked, onOpen, onTrack }: Props) {
  const gap = priceGap(market);
  const hook = market.covered ? cardHook(market) : null;

  return (
    <article className="card">
      <div className="card-top">
        <span>
          {t(market.category)} · {t('closes {d}', { d: t(market.closes) })}
        </span>
        <button
          className="star"
          aria-pressed={tracked}
          aria-label={t('Track: {q}', { q: t(market.question) })}
          onClick={onTrack}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z" />
          </svg>
        </button>
      </div>
      <h2>
        <button className="open" onClick={() => onOpen()}>
          {t(market.question)}
        </button>
      </h2>
      <div className="headline">
        <strong>{marketChance(market)}%</strong>
        <span>{t('chance')}</span>
        <Sparkline points={market.history} />
      </div>
      <dl className="venues">
        {venues.map((venue) => {
          const price = market.prices[venue];
          return (
            <div key={venue} className={venue.toLowerCase()}>
              <dt>{t(venue)}</dt>
              <dd className="bar">
                <i style={{ width: `${price ?? 0}%` }} />
              </dd>
              <dd className="num">{price === null ? t('Not listed') : `${price}¢`}</dd>
            </div>
          );
        })}
      </dl>
      <div className="card-foot">
        <span>{t('${v}M volume', { v: market.volume.toFixed(1) })}</span>
        {gap !== null && gap >= 4 && <b className="gap">{t('{g}¢ apart', { g: gap })}</b>}
        {!hook && <span className="cta">{t('Details')}</span>}
      </div>
      {hook && (
        <button className="hook" onClick={() => onOpen(hook.id)}>
          <span>{hook.text}</span>
          <small>{t('Ask AI')}</small>
        </button>
      )}
    </article>
  );
}
