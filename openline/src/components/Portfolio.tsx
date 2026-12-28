import { useState } from 'react';
import type { Account } from '../account';
import { cent, count, percent, signedUsd, tone, usd, when } from '../format';
import { t } from '../i18n';
import { quoteKey, useQuotes, type Quotes } from '../market';
import { previewClose, replay, START, valueOf, type Fill, type Holding } from '../trade';
import { venueName, venues, type Venue } from '../venues';
import { Spark } from './Icon';
import { problemText } from './Order';

/** 지갑 전체를 지금 시세로 계산합니다. 시세가 없는 보유분은 들어간 금액으로 두고 따로 셉니다. */
export function useWalletValue(fills: Fill[], extra: Quotes = {}) {
  const wallet = replay(fills);
  const { quotes: base, connected } = useQuotes(
    wallet.holdings.map((h) => h.event),
    wallet.holdings.map((h) => quoteKey(h.venue, h.market)),
  );
  // 같은 시장의 시세가 둘이면 더 늦게 받은 것을 씁니다.
  const quotes = { ...base };
  for (const [key, q] of Object.entries(extra))
    if (!base[key] || base[key].at < q.at) quotes[key] = q;
  const values = new Map(
    wallet.holdings.map((h) => [h.key, valueOf(h, quotes[quoteKey(h.venue, h.market)])]),
  );
  const invested = wallet.holdings.reduce((sum, h) => sum + (values.get(h.key) ?? h.cost), 0);
  const cost = wallet.holdings.reduce((sum, h) => sum + h.cost, 0);
  return {
    ...wallet,
    quotes,
    connected,
    values,
    invested,
    unrealized: invested - cost,
    total: wallet.cash + invested,
    profit: wallet.cash + invested - START,
    unpriced: [...values.values()].filter((v) => v === null).length,
  };
}

export const kindName = (kind: Fill['kind']) =>
  kind === 'open'
    ? t('Invested', '투자')
    : kind === 'close'
      ? t('Closed', '정리')
      : t('Settled', '결과 확정');

export function Portfolio({ account }: { account: Account }) {
  const w = useWalletValue(account.fills);
  const [tab, setTab] = useState<'open' | 'done' | 'all'>('open');
  const [venue, setVenue] = useState<Venue | 'all'>('all');
  const inVenue = (x: { venue: Venue }) => venue === 'all' || x.venue === venue;
  const newest = [...account.fills].sort((a, b) => b.at.localeCompare(a.at));
  const done = newest.filter((f) => w.results.has(f.id));
  const wins = done.filter((f) => w.results.get(f.id)!.profit > 0).length;
  // 실현 손익이 쌓여 온 흐름. 마지막 점은 지금 보유분까지 더한 값입니다.
  let sum = 0;
  const curve = [
    0,
    ...[...done].reverse().map((f) => (sum += w.results.get(f.id)!.profit)),
    w.profit,
  ];

  return (
    <main className="home portfolio">
      <h1>{t('Portfolio', '투자내역')}</h1>
      <Whose />
      <Storage account={account} />
      {account.fills.length === 0 ? (
        <p className="empty">
          {account.place
            ? t('No investments yet. ', '아직 투자한 내역이 없어요. ')
            : t('Loading your records…', '내역을 불러오는 중이에요…')}
          {account.place && <a href="#home">{t('Browse events', '이벤트 둘러보기')}</a>}
        </p>
      ) : (
        <>
          <section className="summary">
            <div className="lead">
              <span>{t('Total profit or loss', '총 손익')}</span>
              <strong className={tone(w.profit)}>{signedUsd(w.profit)}</strong>
              <small>
                {t(
                  `${percent(w.profit / START)} of ${usd(START, 0)}`,
                  `시작 자금 ${usd(START, 0)}의 ${percent(w.profit / START)}`,
                )}
              </small>
              {done.length > 1 && <Spark values={curve} />}
            </div>
            <dl>
              <Figure
                name={t('Realized', '실현 손익')}
                value={signedUsd(w.realized)}
                tone={tone(w.realized)}
              />
              <Figure
                name={t('Unrealized', '평가 손익')}
                value={signedUsd(w.unrealized)}
                tone={tone(w.unrealized)}
              />
              <Figure
                name={t('Profitable closes', '이익으로 끝난 투자')}
                value={
                  done.length
                    ? t(`${wins} of ${done.length}`, `${done.length}번 중 ${wins}번`)
                    : '–'
                }
              />
              <Figure name={t('Fees paid', '낸 수수료')} value={usd(w.fees)} />
            </dl>
          </section>

          <section>
            <h2>{t('By market', '시장별 손익')}</h2>
            <table className="figures">
              <thead>
                <tr>
                  <th />
                  <th>{t('Realized', '실현')}</th>
                  <th>{t('Unrealized', '평가')}</th>
                  <th>{t('Fees', '수수료')}</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((v) => {
                  const realized = done
                    .filter((f) => f.venue === v)
                    .reduce((s, f) => s + w.results.get(f.id)!.profit, 0);
                  const held = w.holdings
                    .filter((h) => h.venue === v)
                    .reduce((s, h) => s + (w.values.get(h.key) ?? h.cost) - h.cost, 0);
                  const fees = account.fills
                    .filter((f) => f.venue === v)
                    .reduce((s, f) => s + f.fee, 0);
                  return (
                    <tr key={v}>
                      <th>{venueName[v]}</th>
                      <td className={tone(realized)}>{signedUsd(realized)}</td>
                      <td className={tone(held)}>{signedUsd(held)}</td>
                      <td>{usd(fees)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section>
            <div className="toolbar">
              <div className="chips" role="group" aria-label={t('Show', '보기')}>
                {(
                  [
                    ['open', t(`Holding ${w.holdings.length}`, `보유 중 ${w.holdings.length}`)],
                    ['done', t(`Finished ${done.length}`, `끝난 투자 ${done.length}`)],
                    ['all', t(`All fills ${newest.length}`, `전체 체결 ${newest.length}`)],
                  ] as const
                ).map(([id, label]) => (
                  <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
                    {label}
                  </button>
                ))}
              </div>
              <select
                id="venue"
                aria-label={t('Market', '시장')}
                value={venue}
                onChange={(e) => setVenue(e.target.value as Venue | 'all')}
              >
                <option value="all">{t('Both markets', '두 시장 모두')}</option>
                {venues.map((v) => (
                  <option key={v} value={v}>
                    {venueName[v]}
                  </option>
                ))}
              </select>
            </div>
            {tab === 'open' ? (
              <Holdings list={w.holdings.filter(inVenue)} quotes={w.quotes} account={account} />
            ) : (
              <History
                list={(tab === 'done' ? done : newest).filter(inVenue)}
                results={w.results}
              />
            )}
          </section>
        </>
      )}
    </main>
  );
}

export const Figure = ({
  name,
  value,
  tone = '',
}: {
  name: string;
  value: string;
  tone?: string;
}) => (
  <div>
    <dt>{name}</dt>
    <dd className={tone}>{value}</dd>
  </div>
);

function Holdings({
  list,
  quotes,
  account,
}: {
  list: Holding[];
  quotes: Quotes;
  account: Account;
}) {
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  if (!list.length)
    return <p className="empty">{t('Nothing held.', '보유 중인 투자가 없어요.')}</p>;
  return (
    <ul className="holdings">
      {list.map((h) => {
        const quote = quotes[quoteKey(h.venue, h.market)];
        const value = valueOf(h, quote);
        const profit = value === null ? null : value - h.cost;
        const exit = quote?.open ? previewClose(quote, h.side, h.shares) : null;
        return (
          <li key={h.key}>
            <a href={`#m-${h.event}`}>
              <small>{h.title}</small>
              <strong>{h.name}</strong>
            </a>
            <div className="result">
              {profit === null ? (
                <small>{t('No price', '시세 없음')}</small>
              ) : (
                <>
                  <b className={tone(profit)}>{signedUsd(profit)}</b>
                  <small className={tone(profit)}>{percent(profit / h.cost)}</small>
                </>
              )}
            </div>
            <dl>
              <Figure name={t('Market', '시장')} value={venueName[h.venue]} />
              <Figure name={t('Contracts', '계약')} value={count(h.shares)} />
              <Figure name={t('Avg cost', '평균 단가')} value={cent((h.cost / h.shares) * 100)} />
              <Figure
                name={t('Now', '현재 단가')}
                value={value === null ? '–' : cent((value / h.shares) * 100)}
              />
              <Figure name={t('Put in', '넣은 금액')} value={usd(h.cost)} />
              <Figure name={t('Value', '평가금액')} value={value === null ? '–' : usd(value)} />
            </dl>
            {asking === h.key && exit ? (
              <div className="confirm">
                <p>
                  {t(
                    `Close ${count(exit.shares)} contracts at ${cent(exit.price)} and get ${usd(exit.total)} after a ${usd(exit.fee)} fee?`,
                    `${count(exit.shares)}계약을 ${cent(exit.price)}에 정리하면 수수료 ${usd(exit.fee)}를 빼고 ${usd(exit.total)}를 받아요.`,
                  )}
                  {exit.partial &&
                    t(' That’s all the size at this price.', ' 이 단가의 물량이 여기까지예요.')}
                </p>
                <button
                  className="primary"
                  disabled={pending}
                  onClick={async () => {
                    setPending(true);
                    setError('');
                    try {
                      await account.trade(h, quote);
                      setAsking(null);
                    } catch (e) {
                      setError(problemText((e as Error).message));
                    } finally {
                      setPending(false);
                    }
                  }}
                >
                  {t('Close it', '정리하기')}
                </button>
                <button onClick={() => setAsking(null)}>{t('Keep', '그대로 두기')}</button>
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
              </div>
            ) : (
              <button
                disabled={!exit}
                onClick={() => {
                  setError('');
                  setAsking(h.key);
                }}
              >
                {exit
                  ? t('Close', '정리하기')
                  : quote && !quote.open
                    ? t('Waiting for the result', '결과를 기다리는 중')
                    : t('No one to take it now', '지금은 정리할 수 없어요')}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function History({
  list,
  results,
}: {
  list: Fill[];
  results: Map<string, { profit: number; cost: number }>;
}) {
  if (!list.length) return <p className="empty">{t('Nothing here yet.', '아직 내역이 없어요.')}</p>;
  return (
    <ul className="history">
      {list.map((f) => {
        const result = results.get(f.id);
        const flow = (f.shares * f.price) / 100;
        return (
          <li key={f.id}>
            <span className="grow">
              <small>
                {kindName(f.kind)} · {venueName[f.venue]} · {when(f.at)}
              </small>
              <strong>{f.name}</strong>
              <small>{f.title}</small>
              <small>
                {t(
                  `${count(f.shares)} contracts at ${cent(f.price)}, fee ${usd(f.fee)}`,
                  `${count(f.shares)}계약 × ${cent(f.price)}, 수수료 ${usd(f.fee)}`,
                )}
              </small>
            </span>
            <span className="result">
              {result ? (
                <>
                  <b className={tone(result.profit)}>{signedUsd(result.profit)}</b>
                  <small className={tone(result.profit)}>
                    {percent(result.profit / result.cost)}
                  </small>
                </>
              ) : (
                <b>{usd(-(flow + f.fee))}</b>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** 체결이 어디에 저장되는지 숨기지 않습니다. */
export function Storage({ account }: { account: Account }) {
  if (account.trouble)
    return (
      <p className="caution" role="alert">
        {t(
          'Can’t reach the database. New investments are paused until it answers.',
          '데이터베이스에 연결하지 못했어요. 연결될 때까지 새 투자는 멈춰요.',
        )}
      </p>
    );
  if (account.place === 'browser')
    return (
      <p className="caution">
        {t(
          'The database isn’t available here, so records stay in this browser only.',
          '여기서는 데이터베이스를 쓸 수 없어 이 브라우저에만 저장돼요.',
        )}
      </p>
    );
  return null;
}

/** 내 투자와 듀엣의 투자를 오갑니다. 지갑은 서로 다릅니다. */
export function Whose({ duet = false }: { duet?: boolean }) {
  return (
    <nav className="whose">
      <a href="#portfolio" aria-current={duet ? undefined : 'page'}>
        {t('Mine', '내 투자')}
      </a>
      <a href="#duet" aria-current={duet ? 'page' : undefined}>
        {t('Duet’s', '듀엣 투자')}
      </a>
    </nav>
  );
}
