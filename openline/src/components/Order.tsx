import { useState } from 'react';
import type { Account, Problem, Target } from '../account';
import { cent, count, usd } from '../format';
import { t } from '../i18n';
import type { Priced } from '../market';
import { askOf, askSize, previewOpen, type Fill } from '../trade';
import { venueName } from '../venues';

export const problemText = (code: string) => {
  const all: Record<Problem, string> = {
    'no-quote': t(
      'No current price. Try again in a moment.',
      '지금 시세를 받지 못했어요. 잠시 뒤 다시 해 주세요.',
    ),
    closed: t('This market has stopped trading.', '이 시장은 거래가 끝났어요.'),
    'too-small': t('The minimum is $1.', '최소 $1부터예요.'),
    'no-cash': t('That’s more than your cash.', '가진 현금보다 많아요.'),
    'not-held': t('You no longer hold this.', '이미 정리한 투자예요.'),
    'no-size': t(
      'Nothing can be filled at this price.',
      '지금 단가로는 체결할 수 있는 물량이 없어요.',
    ),
    failed: t('It wasn’t saved. Try again.', '저장하지 못했어요. 다시 해 주세요.'),
  };
  return all[code as Problem] ?? all.failed;
};

export function Order({
  target,
  quote,
  account,
  cash,
  onClose,
}: {
  target: Target;
  quote: Priced | undefined;
  account: Account;
  cash: number;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState('100');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Fill | null>(null);
  const budget = Number(amount);
  const preview = quote?.open ? previewOpen(quote, target.side, budget) : null;
  const size = quote ? askSize(quote, target.side) : null;
  const blocked = !(budget >= 1)
    ? 'too-small'
    : budget > cash
      ? 'no-cash'
      : preview
        ? ''
        : 'no-size';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked || pending) return;
    setPending(true);
    setError('');
    try {
      setDone(await account.trade(target, quote, budget));
    } catch (e) {
      setError(problemText((e as Error).message));
    } finally {
      setPending(false);
    }
  };

  return (
    <aside className="order" aria-label={t('Practice order', '모의 투자')}>
      <header>
        <div>
          <h2>{target.name}</h2>
          <p>{venueName[target.venue]}</p>
        </div>
        <button onClick={onClose}>{t('Close', '닫기')}</button>
      </header>
      {done ? (
        <div className="done" role="status">
          <p className="big">{t('Filled', '체결됐어요')}</p>
          <dl>
            <Item name={t('Price', '체결 단가')} value={cent(done.price)} />
            <Item name={t('Contracts', '계약 수')} value={count(done.shares)} />
            <Item name={t('Fee', '수수료')} value={usd(done.fee)} />
            <Item
              name={t('Total', '나간 금액')}
              value={usd((done.shares * done.price) / 100 + done.fee)}
            />
          </dl>
          <a className="primary" href="#portfolio">
            {t('See portfolio', '투자내역 보기')}
          </a>
        </div>
      ) : (
        <form onSubmit={submit}>
          <label htmlFor="amount">{t('Amount, fee included', '금액 (수수료 포함)')}</label>
          <div className="money">
            <span>$</span>
            <input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
            />
          </div>
          <div className="chips">
            {[25, 100, 500].map((n) => (
              <button type="button" key={n} onClick={() => setAmount(String(n))}>
                ${n}
              </button>
            ))}
            <button type="button" onClick={() => setAmount(String(Math.floor(cash * 100) / 100))}>
              {t('Max', '전부')}
            </button>
          </div>
          <p className="fine">{t(`Cash ${usd(cash)}`, `현금 ${usd(cash)}`)}</p>
          {preview && (
            <dl>
              <Item name={t('Average price', '평균 단가')} value={cent(preview.price)} />
              <Item name={t('Contracts', '계약 수')} value={count(preview.shares)} />
              <Item name={t('Fee', '수수료')} value={usd(preview.fee)} />
              <Item
                name={t('If right', '맞으면 받는 금액')}
                value={`${usd(preview.shares)} (+${(((preview.shares - preview.total) / preview.total) * 100).toFixed(0)}%)`}
              />
              <Item name={t('If wrong', '틀리면')} value={usd(-preview.total)} />
              <Item
                name={t('Break-even chance', '본전에 필요한 확률')}
                value={`${((preview.total / preview.shares) * 100).toFixed(1)}%`}
              />
            </dl>
          )}
          {preview && quote && preview.price - (askOf(quote, target.side) ?? 0) >= 0.05 && (
            <p className="fine">
              {t(
                `The best price is ${cent(askOf(quote, target.side))}, but only ${count(size ?? 0)} contracts are offered there. The rest fills at higher prices, so your average is ${cent(preview.price)}.`,
                `가장 싼 단가는 ${cent(askOf(quote, target.side))}인데 ${count(size ?? 0)}계약뿐이에요. 나머지는 더 비싸게 체결돼 평균 ${cent(preview.price)}예요.`,
              )}
            </p>
          )}
          {preview?.partial && (
            <p className="caution">
              {t(
                `Only ${count(preview.shares)} contracts are on offer, so ${usd(preview.total)} would be filled.`,
                `나와 있는 물량이 ${count(preview.shares)}계약뿐이라 ${usd(preview.total)}만 체결돼요.`,
              )}
            </p>
          )}
          {size === null && (
            <p className="fine">
              {t(
                `${venueName[target.venue]} doesn’t show how much is offered here, so we assume all of it fills. A large real order could cost more.`,
                `${venueName[target.venue]}는 이 단가의 물량을 알 수 없어 전부 체결된다고 봐요. 실제로 큰 금액이면 더 비싸질 수 있어요.`,
              )}
            </p>
          )}
          {(error || (amount && blocked)) && (
            <p className="error" role="alert">
              {error || problemText(blocked)}
            </p>
          )}
          <button className="primary" disabled={!!blocked || pending || !account.place}>
            {pending ? t('Filling…', '체결하는 중…') : t('Invest play money', '가상으로 투자하기')}
          </button>
        </form>
      )}
    </aside>
  );
}

const Item = ({ name, value }: { name: string; value: string }) => (
  <div>
    <dt>{name}</dt>
    <dd>{value}</dd>
  </div>
);
