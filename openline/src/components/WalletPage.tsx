import { useState } from 'react';
import { useDuet, type Account } from '../account';
import { audit } from '../audit';
import { ago, percent, signedUsd, tone, usd, when } from '../format';
import { t } from '../i18n';
import { START } from '../trade';
import { kindName, Storage, Switch, useWalletValue } from './Portfolio';

/** 내 지갑과 듀엣 지갑. 돈은 따로 두고, '전체'에서는 둘을 더해 한꺼번에 보여 줍니다. */
export function WalletPage({ account, view }: { account: Account; view: 'all' | 'mine' | 'duet' }) {
  const duet = useDuet();
  // 매시간 저장하는 시세에는 두 지갑의 보유분이 모두 들어 있습니다.
  const latest = duet.marks.at(-1)?.quotes;
  const mine = useWalletValue(account.fills, latest);
  const his = useWalletValue(duet.fills, latest);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(30);
  // 이 페이지에 데이터베이스가 없으면(PC 서버) 듀엣 지갑은 없습니다.
  const noDuet = duet.state === 'none' || duet.state === 'failed';
  const wallets = [
    { id: 'mine', name: t('Mine', '내 지갑'), w: mine, fills: account.fills, href: '#portfolio' },
    { id: 'duet', name: t('Duet', '듀엣 지갑'), w: his, fills: duet.fills, href: '#duet' },
  ].filter((x) => (view === 'all' ? x.id === 'mine' || !noDuet : x.id === view));
  const sum = (pick: (w: typeof mine) => number) => wallets.reduce((n, x) => n + pick(x.w), 0);
  const total = sum((w) => w.total);
  const profit = sum((w) => w.profit);
  const cash = sum((w) => w.cash);
  const unpriced = sum((w) => w.unpriced);
  const start = START * wallets.length;
  const share = Math.max(0, Math.min(1, cash / Math.max(total, 1)));
  const priced = wallets
    .map((x) => x.w.priced)
    .filter(Boolean)
    .sort()[0];
  const held = wallets.flatMap((x) => x.w.holdings.map((h) => ({ ...x, h })));
  const flows = wallets
    .flatMap((x) => x.fills.map((f) => ({ ...x, f })))
    .sort((a, b) => b.f.at.localeCompare(a.f.at));
  const wrong = wallets.flatMap((x) => audit(x.fills));
  const loading =
    (view !== 'duet' && !account.place) || (view !== 'mine' && duet.state === 'loading');

  return (
    <main className="home wallet">
      <h1>{t('Wallet', '지갑')}</h1>
      <Switch
        now={view === 'all' ? 'wallet' : `wallet/${view}`}
        places={[
          ['wallet', t('All', '전체')],
          ['wallet/mine', t('Mine', '내 지갑')],
          ['wallet/duet', t('Duet', '듀엣 지갑')],
        ]}
      />
      {view !== 'duet' && <Storage account={account} />}
      {view !== 'mine' && noDuet && (
        <p className="fine">
          {duet.state === 'none'
            ? t(
                'Duet’s wallet is only on the claude.ai page.',
                '듀엣 지갑은 claude.ai 페이지에서만 볼 수 있어요.',
              )
            : t(
                'Can’t load Duet’s wallet. Reload to try again.',
                '듀엣 지갑을 불러오지 못했어요. 새로고침해 주세요.',
              )}
        </p>
      )}
      {loading ? (
        <p className="empty">{t('Loading…', '지갑을 불러오는 중이에요…')}</p>
      ) : view === 'duet' && noDuet ? null : (
        <>
          <section className="balance">
            <span>{t('Total assets (play money)', '총 자산 (가상 자금)')}</span>
            <strong>{usd(total)}</strong>
            <span className={tone(profit)}>
              {signedUsd(profit)} ({percent(profit / start)})
            </span>
            <div className="split-bar" aria-hidden="true">
              <i style={{ width: `${share * 100}%` }} />
            </div>
            <dl>
              <div>
                <dt>{t('Cash', '쓸 수 있는 현금')}</dt>
                <dd>{usd(cash)}</dd>
              </div>
              <div>
                <dt>{t('In investments', '투자 중인 평가금액')}</dt>
                <dd>{usd(sum((w) => w.invested))}</dd>
              </div>
            </dl>
            {priced && !wallets.some((x) => x.w.connected) && (
              <p className="fine">
                {t(
                  `Valued at prices from ${ago(priced)}. They change only when new prices are saved.`,
                  `${ago(priced)} 시세로 계산했어요. 새 시세를 저장할 때만 바뀌어요.`,
                )}
              </p>
            )}
            {unpriced > 0 && (
              <p className="fine">
                {t(
                  `${unpriced} holding(s) have no price now and are counted at what you put in.`,
                  `지금 시세가 없는 ${unpriced}건은 넣은 금액으로 계산했어요.`,
                )}
              </p>
            )}
            {wrong.length > 0 ? (
              <p className="caution" role="alert">
                {t(
                  `${wrong.length} record problem(s) found, so these totals may be wrong.`,
                  `기록에서 이상한 점 ${wrong.length}건을 찾았어요. 위 금액이 틀릴 수 있어요.`,
                )}
              </p>
            ) : (
              flows.length > 0 && (
                <p className="fine">
                  {t(
                    `Recalculated from all ${flows.length} records. No problems found.`,
                    `기록 ${flows.length}건을 처음부터 다시 계산해 확인했고, 이상이 없어요.`,
                  )}
                </p>
              )
            )}
          </section>
          {wallets.length > 1 && (
            <section>
              <h2>{t('By wallet', '지갑별')}</h2>
              <ul className="history">
                {wallets.map(({ id, name, w }) => (
                  <li key={id}>
                    <a className="grow" href={`#wallet/${id}`}>
                      <strong>{name}</strong>
                      <small>
                        {t(
                          `Cash ${usd(w.cash)}, invested ${usd(w.invested)}`,
                          `현금 ${usd(w.cash)}, 투자 중 ${usd(w.invested)}`,
                        )}
                      </small>
                    </a>
                    <span className="result">
                      <b>{usd(w.total)}</b>
                      <small className={tone(w.profit)}>{signedUsd(w.profit)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2>{t(`Invested now ${held.length}`, `투자 중 ${held.length}`)}</h2>
            {held.length === 0 && (
              <p className="empty">{t('Nothing held.', '보유 중인 투자가 없어요.')}</p>
            )}
            <ul className="history">
              {held.map(({ id, name, w, h, href }) => {
                const value = w.values.get(h.key) ?? null;
                return (
                  <li key={id + h.key}>
                    <a className="grow" href={href}>
                      <small>
                        {[wallets.length > 1 && name, h.title].filter(Boolean).join(' · ')}
                      </small>
                      <strong>{h.name}</strong>
                      <small>{t(`Put in ${usd(h.cost)}`, `넣은 금액 ${usd(h.cost)}`)}</small>
                    </a>
                    <span className="result">
                      <b>{value === null ? t('No price', '시세 없음') : usd(value)}</b>
                      {value !== null && (
                        <small className={tone(value - h.cost)}>
                          {signedUsd(value - h.cost)} ({percent((value - h.cost) / h.cost)})
                        </small>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <h2>{t('Money in and out', '자금 흐름')}</h2>
            <ul className="history">
              {flows.slice(0, shown).map(({ id, name, w, f }) => {
                const gross = (f.shares * f.price) / 100;
                return (
                  <li key={id + f.id}>
                    <span className="grow">
                      <strong>{f.name}</strong>
                      <small>{f.title}</small>
                      <small>
                        {[wallets.length > 1 && name, kindName(f.kind), when(f.at)]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    </span>
                    <span className="result">
                      <b>{signedUsd(f.kind === 'open' ? -(gross + f.fee) : gross - f.fee)}</b>
                      <small>
                        {t(
                          `Cash ${usd(w.balance.get(f.id)!)}`,
                          `잔액 ${usd(w.balance.get(f.id)!)}`,
                        )}
                      </small>
                    </span>
                  </li>
                );
              })}
              {wallets.map(({ id, name }) => (
                <li key={id}>
                  <span className="grow">
                    <strong>{t('Starting money', '시작 자금')}</strong>
                    {wallets.length > 1 && <small>{name}</small>}
                  </span>
                  <span className="result">
                    <b>{signedUsd(START)}</b>
                  </span>
                </li>
              ))}
            </ul>
            {flows.length > shown && (
              <button className="more" onClick={() => setShown(shown + 30)}>
                {t('Show more', '더 보기')}
              </button>
            )}
          </section>
          {view === 'mine' && account.fills.length > 0 && (
            <section>
              {asking ? (
                <div className="confirm">
                  <p>
                    {t(
                      `This deletes all ${account.fills.length} fills for good and starts again with ${usd(START, 0)}.`,
                      `체결 ${account.fills.length}건을 모두 지우고 ${usd(START, 0)}로 다시 시작해요. 되돌릴 수 없어요.`,
                    )}
                  </p>
                  <button
                    className="danger"
                    onClick={() =>
                      account.reset().then(
                        () => setAsking(false),
                        () => setFailed(true),
                      )
                    }
                  >
                    {t('Delete and restart', '지우고 다시 시작')}
                  </button>
                  <button onClick={() => setAsking(false)}>{t('Cancel', '취소')}</button>
                  {failed && (
                    <p className="error">
                      {t(
                        'Couldn’t delete everything. Try again.',
                        '모두 지우지 못했어요. 다시 해 주세요.',
                      )}
                    </p>
                  )}
                </div>
              ) : (
                <button onClick={() => setAsking(true)}>
                  {t('Start over', '처음부터 다시 하기')}
                </button>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
