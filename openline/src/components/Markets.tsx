import { useEffect, useState } from 'react';
import { ago, cent, chanceText, day, short } from '../format';
import { ended, late } from '../ended';
import { t, type Text } from '../i18n';
import { chanceOf, isLive, useTops, type Item, type Loaded, type Listing } from '../market';
import type { Side } from '../trade';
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
  const events = (listing.data?.events ?? []).filter(
    (e) => live || !ended(e[3], listing.data!.at, now),
  );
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
            `Events and prices come from ${venueName.p}. Events that can no longer be traded are not shown.`,
            `이벤트와 단가는 ${venueName.p}에서 받아요. 거래가 끝난 이벤트는 보여주지 않아요.`,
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
  const [first] = saved;
  const only = saved.length === 1 ? first : null;
  // 두 팀 중 하나를 고르는 경기는 두 팀을 한 줄씩 보여 줍니다.
  const game = first?.[1] && first[0] === first[1][0] ? first : null;
  const chance = (row: Item[6][number]) => chanceOf(row[2], row[3]);
  // 두 팀의 합이 100%가 되게 먼저 반올림합니다.
  const raw = game && chance(game);
  const value = raw === null || raw < 1 || raw > 99 ? raw : Math.round(raw);
  const button = (row: Item[6][number], side: Side, wide = false) => {
    const price = side === 'yes' ? row[2] : row[3];
    const name = row[1]
      ? row[1][side === 'yes' ? 0 : 1]
      : side === 'yes'
        ? t('Yes', '예')
        : t('No', '아니오');
    return (
      <a
        className={`side ${side}`}
        href={`#m-${id}/${row[4]}/${side}`}
        aria-label={`${row[0] || title}, ${name} ${cent(price)}`}
      >
        <span>{name}</span> {wide && <b>{cent(price)}</b>}
      </a>
    );
  };
  return (
    <article className="card event-card">
      <header>
        <a href={`#m-${id}`}>
          <h2>{title}</h2>
          <small>
            {[
              label && t(label.en, label.ko),
              day(ends),
              late(ends) && t('End date passed', '종료일 지남'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </a>
        {only && !game && <Gauge value={chance(only)} />}
        <Star on={on} onClick={() => onWatch(id)} />
      </header>
      {game ? (
        <>
          <div className="teams">
            {(game[1] as [string, string]).map((team, i) => (
              <p key={team}>
                <span>{team}</span>
                <b>{chanceText(value === null ? null : i ? 100 - value : value)}</b>
              </p>
            ))}
          </div>
          <div className="duo">
            {button(game, 'yes', true)}
            {button(game, 'no', true)}
          </div>
        </>
      ) : only ? (
        <div className="duo">
          {only[0] && <p>{only[0]}</p>}
          {button(only, 'yes', true)}
          {button(only, 'no', true)}
        </div>
      ) : (
        <ul className="picks">
          {saved.map((row) => (
            <li key={row[4]}>
              <span>{row[0]}</span>
              <b>{chanceText(chance(row))}</b>
              {button(row, 'yes')}
              {button(row, 'no')}
            </li>
          ))}
        </ul>
      )}
      <footer>
        <span>{t(`$${short(traded)} in 24h`, `24시간 거래 $${short(traded)}`)}</span>
        {total > saved.length && (
          <span>{t(`+${total - saved.length} more`, `외 ${total - saved.length}개`)}</span>
        )}
      </footer>
    </article>
  );
}

/** 확률 하나를 반원 눈금으로 보여 줍니다. */
function Gauge({ value }: { value: number | null }) {
  if (value === null) return null;
  const length = Math.PI * 24;
  return (
    <span className="gauge">
      <svg viewBox="0 0 60 34" width="60" height="34" aria-hidden="true">
        <path d="M6 30a24 24 0 0148 0" />
        <path
          className="fill"
          d="M6 30a24 24 0 0148 0"
          strokeDasharray={`${(length * value) / 100} ${length}`}
        />
      </svg>
      <b>{chanceText(value)}</b>
    </span>
  );
}
