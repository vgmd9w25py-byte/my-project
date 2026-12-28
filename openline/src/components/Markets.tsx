import { useEffect, useState } from 'react';
import { ago, cent, day, short } from '../format';
import { ended } from '../ended';
import { t, type Text } from '../i18n';
import { isLive, useTops, type Item, type Loaded, type Listing } from '../market';
import { venueName } from '../venues';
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
  query,
  watched,
  onWatch,
}: {
  listing: Loaded<Listing>;
  sector: string;
  onSector: (sector: string) => void;
  query: string;
  watched: string[];
  onWatch: (id: string) => void;
}) {
  const [shown, setShown] = useState(PAGE);
  const search = query.trim().toLowerCase();
  useEffect(() => setShown(PAGE), [sector, search]);

  const [live, setLive] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    isLive().then(setLive);
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  // 목록을 받은 뒤에 끝난 이벤트도 화면에서 뺍니다.
  const events = (listing.data?.events ?? []).filter((e) => !ended(e[3], e[2], live, now));
  const terms = search.split(/\s+/).filter(Boolean);
  const found = events.filter(([id, title, topic, , , , rows]) =>
    terms.length
      ? terms.every((w) => `${title} ${rows.map((r) => r[0]).join(' ')}`.toLowerCase().includes(w))
      : sector === 'all' || (sector === 'watch' ? watched.includes(id) : topic === sector),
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

  const { at } = listing.data;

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
          {found
            .slice(0, shown)
            .filter((item) => tops[item[0]]?.length !== 0)
            .map((item) => (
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
            `Events and prices come from ${venueName.p}. Events that have ended or were never traded are not shown.`,
            `이벤트와 단가는 ${venueName.p}에서 받아요. 끝난 이벤트와 거래가 한 번도 없던 이벤트는 보여주지 않아요.`,
          )}
        </p>
        <p>
          {t(
            'Simulation with play money. No real order is sent. Not affiliated with the exchange.',
            '가상 자금으로 하는 모의 투자예요. 실제 주문은 가지 않아요. 거래소와 제휴한 서비스가 아니에요.',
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
  top?: Item[6];
  on: boolean;
  onWatch: (id: string) => void;
}) {
  const [id, title, topic, ends, traded, total, savedRows] = item;
  const saved = top ?? savedRows;
  const label = sectors.find(([s]) => s === topic)?.[1];
  // 두 팀 중 하나를 고르는 경기는 두 팀을 한 줄씩 보여 줍니다.
  const [first] = saved;
  const rows: [string, number | null][] =
    first?.[1] && first[0] === first[1][0]
      ? [
          [first[1][0], first[2]],
          [first[1][1], first[3]],
        ]
      : saved.map(([name, sides, yes]) => [
          sides ? `${name} · ${sides[0]}` : name || t('Yes', '예'),
          yes,
        ]);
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
          <tbody>
            {rows.map(([name, price]) => (
              <tr key={name}>
                <th>{name}</th>
                <td>{cent(price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </a>
      <footer>
        <span>{t(`$${short(traded)} in 24h`, `24시간 거래 $${short(traded)}`)}</span>
        {total > saved.length && (
          <span>{t(`+${total - saved.length} more`, `외 ${total - saved.length}개`)}</span>
        )}
      </footer>
    </article>
  );
}
