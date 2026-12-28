import { useEffect, useState } from 'react';
import type { Account, Target } from '../account';
import { cent, chanceText, count, day, signedUsd, tone } from '../format';
import { late } from '../ended';
import { t } from '../i18n';
import { chanceOf, loadEvent, quoteKey, useQuotes, type MarketEvent, type Row } from '../market';
import { askOf, replay, valueOf, type Side } from '../trade';
import { venueName } from '../venues';
import { Star } from './Home';
import { Freshness } from './Markets';
import { Order } from './Order';
import { PriceChart } from './PriceChart';

const PAGE = 20;
export const sideLabel = (row: Row, side: Side) =>
  row.s ? row.s[side === 'yes' ? 0 : 1] : side === 'yes' ? t('Yes', '예') : t('No', '아니오');

export function EventPage({
  id,
  start,
  account,
  watched,
  onWatch,
}: {
  id: string;
  /** 카드의 버튼으로 들어오면 고른 결과의 주문 창을 엽니다. */
  start: { market: string; side: Side } | null;
  account: Account;
  watched: boolean;
  onWatch: () => void;
}) {
  const [event, setEvent] = useState<MarketEvent | null | undefined>();
  const [shown, setShown] = useState(PAGE);
  const [pick, setPick] = useState<{ row: number; side: Side } | null>(null);
  useEffect(() => {
    let on = true;
    loadEvent(id).then(
      (e) => {
        if (!on) return;
        setEvent(e ?? null);
        const row = e && start ? e.rows.findIndex((r) => r.q[0] === start.market) : -1;
        if (row >= 0) {
          setShown((n) => Math.max(n, row + 1));
          setPick({ row, side: start!.side });
        } else if (e && matchMedia('(min-width: 961px)').matches) {
          // 넓은 화면에서는 주문 창을 항상 옆에 둡니다.
          setPick({ row: 0, side: 'yes' });
        }
      },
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
      ...visible.map((row) => quoteKey('p', row.q[0])),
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

  const at = Object.values(quotes).reduce((max, q) => (q.at > max ? q.at : max), '');
  const targetOf = (row: Row, side: Side): Target => ({
    venue: 'p',
    market: row.q[0],
    side,
    event: event.id,
    title: event.t,
    name: [row.n, sideLabel(row, side)].filter(Boolean).join(' · '),
  });
  const chosen = pick && event.rows[pick.row];
  const states = visible.map((row) => quotes[quoteKey('p', row.q[0])]).filter(Boolean);
  const closed = states.length > 0 && states.every((q) => !q.open);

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
          {closed ? (
            <p className="caution">
              {t(
                'This event has ended. No new investments.',
                '끝난 이벤트예요. 새로 투자할 수 없어요.',
              )}
            </p>
          ) : (
            late(event.e) && (
              <p className="caution">
                {t(
                  'The listed end date has passed, but this is still trading. The outcome may already be known.',
                  '적힌 종료일은 지났지만 아직 거래 중이에요. 결과가 이미 나왔을 수 있어요.',
                )}
              </p>
            )
          )}
          {at && <Freshness at={at} live={connected && Date.now() - Date.parse(at) < 20_000} />}

          <PriceChart
            rows={event.rows}
            now={event.rows.slice(0, 3).map((r) => {
              const q = quotes[quoteKey('p', r.q[0])];
              return q ? chanceOf(q.yes, q.no) : null;
            })}
          />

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
              {visible.map((row, i) => {
                const quote = quotes[quoteKey('p', row.q[0])];
                return (
                  <li key={row.q[0]}>
                    <h3>
                      <span>{row.n || t('Yes or no', '예 또는 아니오')}</span>
                      <b>{chanceText(quote ? chanceOf(quote.yes, quote.no) : null)}</b>
                    </h3>
                    <div className="line">
                      {(['yes', 'no'] as const).map((side) => {
                        const price = quote?.open && !quote.result ? askOf(quote, side) : null;
                        return (
                          <button
                            key={side}
                            className={`side ${side}`}
                            aria-pressed={pick?.row === i && pick.side === side}
                            disabled={price === null}
                            aria-label={`${row.n || event.t}, ${sideLabel(row, side)} ${cent(price)}`}
                            onClick={() => setPick({ row: i, side })}
                          >
                            <i>{sideLabel(row, side)}</i> <b>{cent(price)}</b>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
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
            <p className="rule-text">
              {event.r || t('No rules in the data.', '자료에 규칙이 없어요.')}
            </p>
            <p className="fine">
              {t(`Rules and prices from ${venueName.p}`, `규칙과 단가 출처: ${venueName.p}`)}
            </p>
          </section>
        </div>
        {chosen && pick && (
          <Order
            key={`${pick.row}${pick.side}`}
            target={targetOf(chosen, pick.side)}
            quote={quotes[quoteKey('p', chosen.q[0])]}
            account={account}
            cash={wallet.cash}
            onClose={() => setPick(null)}
          />
        )}
      </div>
    </main>
  );
}
