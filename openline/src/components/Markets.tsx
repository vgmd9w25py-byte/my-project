import { useEffect, useState } from 'react';
import { ago, cent, day, short } from '../format';
import { t, type Text } from '../i18n';
import { useTops, type Item, type Loaded, type Listing } from '../market';
import { venueName, venues } from '../venues';
import { Star } from './Home';

export const sectors: [string, Text][] = [
  ['all', { en: 'All', ko: '전체' }],
  ['watch', { en: 'Watchlist', ko: '관심' }],
  ['politics', { en: 'Politics', ko: '정치' }],
  ['economy', { en: 'Economy', ko: '경제' }],
  ['finance', { en: 'Finance', ko: '금융' }],
  ['crypto', { en: 'Crypto', ko: '코인' }],
  ['tech', { en: 'Tech', ko: '기술' }],
  ['sports', { en: 'Sports', ko: '스포츠' }],
  ['culture', { en: 'Culture', ko: '문화' }],
  ['weather', { en: 'Weather', ko: '날씨' }],
  ['world', { en: 'World', ko: '세계' }],
];

export type Scope = 'all' | 'both' | 'k' | 'p';
const PAGE = 40;

/** 시세가 언제 것인지 항상 보여 줍니다. */
export function Freshness({ at, live }: { at: string; live: boolean }) {
  return (
    <p className={live ? 'fresh live' : 'fresh'}>
      {live ? t('Live prices', '실시간 시세') : t(`Prices from ${ago(at)}`, `${ago(at)} 시세`)}
    </p>
  );
}

export function Markets({
  listing,
  sector,
  onSector,
  scope,
  onScope,
  query,
  watched,
  onWatch,
}: {
  listing: Loaded<Listing>;
  sector: string;
  onSector: (sector: string) => void;
  scope: Scope;
  onScope: (scope: Scope) => void;
  query: string;
  watched: string[];
  onWatch: (id: string) => void;
}) {
  const [shown, setShown] = useState(PAGE);
  const search = query.trim().toLowerCase();
  useEffect(() => setShown(PAGE), [sector, scope, search]);

  const events = listing.data?.events ?? [];
  const terms = search.split(/\s+/).filter(Boolean);
  const found = events.filter(
    ([id, title, topic, , , , , rows, where]) =>
      (scope === 'all' ||
        (scope === 'both' ? where === 3 : (where & (scope === 'k' ? 1 : 2)) > 0)) &&
      (terms.length
        ? terms.every((w) =>
            `${title} ${rows.map((r) => r[0]).join(' ')}`.toLowerCase().includes(w),
          )
        : sector === 'all' || (sector === 'watch' ? watched.includes(id) : topic === sector)),
  );
  // 가격은 처음부터 60장까지만 새로 받습니다.
  const { tops, connected } = useTops(found.slice(0, Math.min(shown, 60)).map((e) => e[0]));

  if (!listing.data)
    return (
      <main className="home">
        <p className="empty" role="status">
          {listing.state === 'failed'
            ? t(
                'Couldn’t load the events. Reload to try again.',
                '이벤트를 불러오지 못했어요. 새로고침해 주세요.',
              )
            : t('Loading events…', '이벤트를 불러오는 중이에요…')}
        </p>
      </main>
    );

  const { listed, joined, at } = listing.data;

  return (
    <main className="home markets">
      <h1 className="hidden">{t('Markets', '마켓')}</h1>
      <div className="tabs" role="group" aria-label={t('Sectors', '섹터')}>
        {sectors.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={!search && sector === id}
            disabled={!!search}
            onClick={() => onSector(id)}
          >
            {t(label.en, label.ko)}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="chips" role="group" aria-label={t('Market', '시장')}>
          {(
            [
              ['all', t('All', '모두')],
              ['both', t('On both', '양쪽 비교')],
              ['k', venueName.k],
              ['p', venueName.p],
            ] as [Scope, string][]
          ).map(([id, label]) => (
            <button key={id} aria-pressed={scope === id} onClick={() => onScope(id)}>
              {label}
            </button>
          ))}
        </div>
        <p className="fine">
          {t(
            `${found.length.toLocaleString()} events`,
            `이벤트 ${found.length.toLocaleString()}개`,
          )}
        </p>
        <Freshness at={at} live={connected} />
      </div>
      {found.length === 0 ? (
        <p className="empty">
          {sector === 'watch' && !search
            ? t('Star an event to keep it here.', '별표를 누르면 여기에 모여요.')
            : t('No matching events.', '맞는 이벤트가 없어요.')}
        </p>
      ) : (
        <div className="cards">
          {found.slice(0, shown).map((item) => (
            <Card
              key={item[0]}
              item={item}
              top={tops[item[0]]}
              on={watched.includes(item[0])}
              onWatch={onWatch}
            />
          ))}
        </div>
      )}
      {found.length > shown && (
        <button className="more" onClick={() => setShown(shown + PAGE)}>
          {t('Show more', '더 보기')}
        </button>
      )}
      <footer className="about">
        <p>
          {t(
            `${venueName.k} lists ${listed.k.toLocaleString()} open events and ${venueName.p} ${listed.p.toLocaleString()}. Events nobody has traded are left out, and ${joined.toLocaleString()} found on both are shown as one.`,
            `지금 열린 이벤트는 ${venueName.k} ${listed.k.toLocaleString()}개, ${venueName.p} ${listed.p.toLocaleString()}개예요. 거래가 한 번도 없던 이벤트는 뺐고, 양쪽에 다 있는 ${joined.toLocaleString()}개는 하나로 묶었어요.`,
          )}
        </p>
        <p>
          {t(
            'Simulation with play money. No order reaches either market. Not affiliated with them.',
            '가상 자금으로 하는 모의 투자예요. 실제 주문은 어느 시장에도 가지 않아요. 두 회사와 제휴한 서비스가 아니에요.',
          )}
        </p>
      </footer>
    </main>
  );
}

function Card({
  item,
  top,
  on,
  onWatch,
}: {
  item: Item;
  top?: Item[7];
  on: boolean;
  onWatch: (id: string) => void;
}) {
  const [id, title, topic, ends, dayK, dayP, total, savedRows, where] = item;
  const rows = top ?? savedRows;
  const label = sectors.find(([s]) => s === topic)?.[1];
  const has = { k: (where & 1) > 0, p: (where & 2) > 0 };
  const shownVenues = venues.filter((v) => has[v]);
  return (
    <article className="card event-card">
      <header>
        <a href={`#m-${id}`}>
          <h2>{title}</h2>
          <small>{[label && t(label.en, label.ko), day(ends)].filter(Boolean).join(' · ')}</small>
        </a>
        <Star on={on} onClick={() => onWatch(id)} />
      </header>
      <a className="prices" href={`#m-${id}`} aria-hidden="true" tabIndex={-1}>
        <table>
          <thead>
            <tr>
              <th />
              {shownVenues.map((v) => (
                <th key={v}>{venueName[v]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, sides, k, p], i) => (
              <tr key={i}>
                <th>{name || (sides ? sides[0] : t('Yes', '예'))}</th>
                {shownVenues.map((v) => {
                  const price = v === 'k' ? k : p;
                  return <td key={v}>{price ? cent(price[0]) : '–'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </a>
      <footer>
        <span>
          {[
            dayK > 0 && t(`${short(dayK)} contracts`, `${short(dayK)}계약`),
            dayP > 0 && `$${short(dayP)}`,
          ]
            .filter(Boolean)
            .join(' + ') || t('No trades', '거래 없음')}{' '}
          {t('in 24h', '(24시간)')}
        </span>
        {total > rows.length && (
          <span>{t(`+${total - rows.length} more`, `외 ${total - rows.length}개`)}</span>
        )}
      </footer>
    </article>
  );
}
