import { useEffect, useState } from 'react';
import type { Account, Target } from '../account';
import { cent, count, day, signedUsd, tone } from '../format';
import { t } from '../i18n';
import { loadEvent, quoteKey, sideIn, useQuotes, type MarketEvent, type Row } from '../market';
import { askOf, feeOf, replay, valueOf, type Side } from '../trade';
import { venueName, venues, type Venue } from '../venues';
import { Star } from './Home';
import { Freshness } from './Markets';
import { Order } from './Order';

const PAGE = 20;
export const sideLabel = (row: Row, side: Side) =>
  row.s ? row.s[side === 'yes' ? 0 : 1] : side === 'yes' ? t('Yes', '예') : t('No', '아니오');

export function EventPage({
  id,
  account,
  watched,
  onWatch,
}: {
  id: string;
  account: Account;
  watched: boolean;
  onWatch: () => void;
}) {
  const [event, setEvent] = useState<MarketEvent | null | undefined>();
  const [shown, setShown] = useState(PAGE);
  const [pick, setPick] = useState<{ row: number; venue: Venue; side: Side } | null>(null);
  useEffect(() => {
    let on = true;
    loadEvent(id).then(
      (e) => on && setEvent(e ?? null),
      () => on && setEvent(null),
    );
    return () => {
      on = false;
    };
  }, [id]);

  const visible = event?.rows.slice(0, shown) ?? [];
  const wallet = replay(account.fills);
  const mine = wallet.holdings.filter((h) => h.event === id);
  const { quotes, connected } = useQuotes(
    [id],
    [
      ...visible.flatMap((row) => venues.flatMap((v) => (row[v] ? [quoteKey(v, row[v][0])] : []))),
      ...mine.map((h) => quoteKey(h.venue, h.market)),
    ],
  );

  if (!event)
    return (
      <main>
        <a className="back" href="#home">
          {t('All events', '전체 이벤트')}
        </a>
        <p className="empty" role="status">
          {event === null
            ? t('This event is no longer listed.', '이 이벤트는 지금 목록에 없어요.')
            : t('Loading…', '불러오는 중이에요…')}
        </p>
      </main>
    );

  const both = !!event.rk && !!event.rp;
  const present = venues.filter((v) => (v === 'k' ? event.rk : event.rp) !== undefined);
  const at = Object.values(quotes).reduce((max, q) => (q.at > max ? q.at : max), '');
  const targetOf = (row: Row, venue: Venue, side: Side): Target => ({
    venue,
    market: row[venue]![0],
    side: sideIn(row[venue]!, side),
    event: event.id,
    title: event.t,
    name: [row.n, sideLabel(row, side)].filter(Boolean).join(' · '),
  });
  const chosen = pick && event.rows[pick.row];

  return (
    <main className={pick ? 'event ordering' : 'event'}>
      <a className="back" href="#home">
        {t('All events', '전체 이벤트')}
      </a>
      <div className="event-columns">
        <div className="event-main">
          <header className="title">
            <div>
              <h1>{event.t}</h1>
              <p>{event.e && t(`Around ${day(event.e)}`, `${day(event.e)} 무렵`)}</p>
            </div>
            <Star on={watched} onClick={onWatch} />
          </header>
          {at && <Freshness at={at} live={connected} />}

          {mine.length > 0 && (
            <section>
              <h2>{t('You hold', '내 보유')}</h2>
              <ul className="mine">
                {mine.map((h) => {
                  const value = valueOf(h, quotes[quoteKey(h.venue, h.market)]);
                  const profit = value === null ? null : value - h.cost;
                  return (
                    <li key={h.key}>
                      <span>
                        <strong>{h.name}</strong>
                        <small>
                          {venueName[h.venue]} ·{' '}
                          {t(`${count(h.shares)} contracts`, `${count(h.shares)}계약`)}
                        </small>
                      </span>
                      {profit !== null && <b className={tone(profit)}>{signedUsd(profit)}</b>}
                    </li>
                  );
                })}
              </ul>
              <a href="#portfolio">{t('Manage in Portfolio', '투자내역에서 정리하기')}</a>
            </section>
          )}

          <section>
            <h2>{t('Outcomes', '결과별 단가')}</h2>
            <ul className="book">
              {visible.map((row, i) => (
                <li key={`${row.k?.[0]}-${row.p?.[0]}`}>
                  <h3>{row.n || event.t}</h3>
                  {present.map((venue) => {
                    const raw = row[venue];
                    if (!raw)
                      return (
                        <div className="line" key={venue}>
                          <span>{venueName[venue]}</span>
                          <small>{t('Not listed', '이 결과는 없어요')}</small>
                        </div>
                      );
                    const quote = quotes[quoteKey(venue, raw[0])];
                    return (
                      <div className="line" key={venue}>
                        <span>{venueName[venue]}</span>
                        {(['yes', 'no'] as const).map((side) => {
                          const price =
                            quote?.open && !quote.result ? askOf(quote, sideIn(raw, side)) : null;
                          const active =
                            pick?.row === i && pick.venue === venue && pick.side === side;
                          return (
                            <button
                              key={side}
                              className={`side ${side}`}
                              aria-pressed={active}
                              disabled={price === null}
                              aria-label={`${row.n || event.t}, ${venueName[venue]}, ${sideLabel(row, side)} ${cent(price)}`}
                              onClick={() => setPick({ row: i, venue, side })}
                            >
                              <i>{sideLabel(row, side)}</i> <b>{cent(price)}</b>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                  {row.k && row.p && <Cheaper row={row} quotes={quotes} />}
                </li>
              ))}
            </ul>
            {event.rows.length > shown && (
              <button className="more" onClick={() => setShown(shown + 40)}>
                {t(
                  `Show more (${event.rows.length - shown})`,
                  `더 보기 (${event.rows.length - shown}개)`,
                )}
              </button>
            )}
          </section>

          <section>
            <h2>{t('Rules', '판정 규칙')}</h2>
            {both && (
              <p className="caution">
                {t(
                  'We matched these two automatically. The rules can differ, so the same pick can settle differently.',
                  '두 시장의 질문을 자동으로 묶었어요. 규칙이 다르면 같은 선택도 결과가 다를 수 있으니 둘 다 읽어 보세요.',
                )}
              </p>
            )}
            {present.map((v) => (
              <details key={v}>
                <summary>{venueName[v]}</summary>
                <p className="fine">{v === 'k' ? event.tk : event.tp}</p>
                <p className="rule-text">
                  {(v === 'k' ? event.rk : event.rp) ||
                    t('No rules in the data.', '자료에 규칙이 없어요.')}
                </p>
              </details>
            ))}
          </section>
        </div>
        {chosen && pick && (
          <Order
            key={`${pick.row}${pick.venue}${pick.side}`}
            target={targetOf(chosen, pick.venue, pick.side)}
            quote={quotes[quoteKey(pick.venue, chosen[pick.venue]![0])]}
            account={account}
            cash={wallet.cash}
            onClose={() => setPick(null)}
          />
        )}
      </div>
    </main>
  );
}

/** 수수료까지 더했을 때 어느 시장이 싼지. 100계약 기준으로 셉니다. */
function Cheaper({ row, quotes }: { row: Row; quotes: ReturnType<typeof useQuotes>['quotes'] }) {
  const cost = (venue: Venue) => {
    const raw = row[venue]!;
    const quote = quotes[quoteKey(venue, raw[0])];
    const price = quote && askOf(quote, sideIn(raw, 'yes'));
    return price ? price + feeOf(quote, 100, price) : null;
  };
  const [k, p] = [cost('k'), cost('p')];
  if (k === null || p === null) return null;
  const gap = Math.abs(k - p);
  if (gap < 0.1) return <small>{t('Same cost after fees', '수수료를 더하면 비슷해요')}</small>;
  const name = venueName[k < p ? 'k' : 'p'];
  const side = sideLabel(row, 'yes');
  return (
    <small>
      {t(
        `${side} costs ${gap.toFixed(1)}¢ less on ${name} after fees`,
        `수수료를 더하면 ‘${side}’는 ${name}가 ${gap.toFixed(1)}¢ 싸요`,
      )}
    </small>
  );
}
