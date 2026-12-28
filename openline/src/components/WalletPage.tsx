import { useState } from 'react';
import type { Account } from '../account';
import { percent, signedUsd, tone, usd, when } from '../format';
import { t } from '../i18n';
import { START } from '../trade';
import { venueName } from '../venues';
import { Storage, useWalletValue } from './Portfolio';

export function WalletPage({ account }: { account: Account }) {
  const w = useWalletValue(account.fills);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(30);
  const newest = [...account.fills].sort((a, b) => b.at.localeCompare(a.at));
  const share = Math.max(0, Math.min(1, w.cash / Math.max(w.total, 1)));

  return (
    <main className="home wallet">
      <h1>{t('Wallet', '지갑')}</h1>
      <Storage account={account} />
      {!account.place ? (
        <p className="empty">{t('Loading your wallet…', '지갑을 불러오는 중이에요…')}</p>
      ) : (
        <>
          <section className="balance">
            <span>{t('Total assets (play money)', '총 자산 (가상 자금)')}</span>
            <strong>{usd(w.total)}</strong>
            <span className={tone(w.profit)}>
              {signedUsd(w.profit)} ({percent(w.profit / START)})
            </span>
            <div className="split-bar" aria-hidden="true">
              <i style={{ width: `${share * 100}%` }} />
            </div>
            <dl>
              <div>
                <dt>{t('Cash', '쓸 수 있는 현금')}</dt>
                <dd>{usd(w.cash)}</dd>
              </div>
              <div>
                <dt>{t('In investments', '투자 중인 평가금액')}</dt>
                <dd>{usd(w.invested)}</dd>
              </div>
            </dl>
            {w.unpriced > 0 && (
              <p className="fine">
                {t(
                  `${w.unpriced} holding(s) have no price now and are counted at what you put in.`,
                  `지금 시세가 없는 ${w.unpriced}건은 넣은 금액으로 계산했어요.`,
                )}
              </p>
            )}
          </section>
          <section>
            <h2>{t('Money in and out', '자금 흐름')}</h2>
            <ul className="history">
              {newest.slice(0, shown).map((f) => {
                const flow =
                  f.kind === 'open'
                    ? -((f.shares * f.price) / 100 + f.fee)
                    : (f.shares * f.price) / 100 - f.fee;
                return (
                  <li key={f.id}>
                    <span className="grow">
                      <strong>{f.name}</strong>
                      <small>
                        {f.kind === 'open'
                          ? t('Invested', '투자')
                          : f.kind === 'close'
                            ? t('Closed', '정리')
                            : t('Settled', '결과 확정')}{' '}
                        · {venueName[f.venue]} · {when(f.at)}
                      </small>
                    </span>
                    <span className="result">
                      <b>{signedUsd(flow)}</b>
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
              <li>
                <span className="grow">
                  <strong>{t('Starting money', '시작 자금')}</strong>
                </span>
                <span className="result">
                  <b>{signedUsd(START)}</b>
                </span>
              </li>
            </ul>
            {newest.length > shown && (
              <button className="more" onClick={() => setShown(shown + 30)}>
                {t('Show more', '더 보기')}
              </button>
            )}
          </section>
          {account.fills.length > 0 && (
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
