import type { DuetFill } from '../account';
import { cent, count, percent, signedUsd, tone, usd, when } from '../format';
import { t } from '../i18n';
import { quoteKey } from '../market';
import { keyOf, valueOf } from '../trade';
import { Figure, kindName, type WalletValue } from './Portfolio';
import { venueName } from '../venues';

/** 기록 한 건의 전부: 언제, 어떤 시세로, 얼마에, 왜, 그 뒤 어떻게 됐는지. */
export function DuetTrade({
  id,
  fills,
  wallet,
}: {
  id: string;
  fills: DuetFill[];
  wallet: WalletValue;
}) {
  const fill = fills.find((f) => f.id === id);
  if (!fill)
    return (
      <p className="empty">
        {t('No such record.', '이 기록을 찾지 못했어요.')}{' '}
        <a href="#duet">{t('Back', '돌아가기')}</a>
      </p>
    );
  const key = keyOf(fill);
  const same = fills.filter((f) => keyOf(f) === key).sort((a, b) => a.at.localeCompare(b.at));
  const held = wallet.holdings.find((h) => h.key === key);
  const value = held ? valueOf(held, wallet.quotes[quoteKey(held.venue, held.market)]) : null;
  const result = wallet.results.get(id);
  const gross = (fill.shares * fill.price) / 100;
  const spent = gross + fill.fee;
  const even = (spent / fill.shares) * 100;
  const opened = fill.kind === 'open';

  return (
    <article className="trade">
      <a className="back" href="#duet">
        {t('Duet’s trades', '듀엣 투자')}
      </a>
      <header>
        <p>
          {kindName(fill.kind)} · {venueName[fill.venue]}
        </p>
        <h2>{fill.name}</h2>
        <a href={`#m-${fill.event}`}>{fill.title}</a>
      </header>

      {fill.reason && (
        <section>
          <h3>{opened ? t('Why', '투자한 이유') : t('Why it closed', '정리한 이유')}</h3>
          <p className="rule-text">{fill.reason}</p>
          <Sources fill={fill} />
        </section>
      )}

      {opened && fill.chance !== undefined && (
        <section>
          <h3>{t('Price against estimate', '단가와 추정 확률')}</h3>
          <dl className="facts">
            <Figure
              name={t('Break-even chance', '본전에 필요한 확률')}
              value={`${even.toFixed(1)}%`}
            />
            <Figure name={t('Duet’s estimate', '듀엣이 본 확률')} value={`${fill.chance}%`} />
            <Figure
              name={t('Difference', '차이')}
              value={`${fill.chance - even > 0 ? '+' : '−'}${Math.abs(fill.chance - even).toFixed(1)}%p`}
            />
          </dl>
        </section>
      )}

      <section>
        <h3>{t('Fill', '체결 내용')}</h3>
        <dl className="facts">
          <Figure name={t('Price', '체결 단가')} value={cent(fill.price)} />
          <Figure name={t('Contracts', '계약 수')} value={count(fill.shares)} />
          <Figure name={t('Amount', '계약 금액')} value={usd(gross)} />
          <Figure name={t('Fee', '수수료')} value={usd(fill.fee)} />
          <Figure
            name={opened ? t('Paid', '나간 돈') : t('Received', '들어온 돈')}
            value={usd(opened ? spent : gross - fill.fee)}
          />
          <Figure name={t('Cash after', '이후 현금')} value={usd(wallet.balance.get(id) ?? 0)} />
          {opened && <Figure name={t('If right', '맞으면 받는 금액')} value={usd(fill.shares)} />}
          {opened && <Figure name={t('If wrong', '틀리면')} value={usd(-spent)} />}
          {result && (
            <Figure
              name={t('Profit or loss', '손익')}
              value={`${signedUsd(result.profit)} (${percent(result.profit / result.cost)})`}
              tone={tone(result.profit)}
            />
          )}
        </dl>
      </section>

      <section>
        <h3>{t('What happened in this market', '이 시장의 흐름')}</h3>
        <ol className="steps">
          {same.map((f) => {
            const r = wallet.results.get(f.id);
            return (
              <li key={f.id} aria-current={f.id === id ? 'step' : undefined}>
                <span>
                  <strong>{kindName(f.kind)}</strong>
                  <small>
                    {when(f.at)} · {count(f.shares)} × {cent(f.price)}
                  </small>
                </span>
                {r ? (
                  <b className={tone(r.profit)}>{signedUsd(r.profit)}</b>
                ) : (
                  <b>{usd(-((f.shares * f.price) / 100 + f.fee))}</b>
                )}
              </li>
            );
          })}
          {held && (
            <li>
              <span>
                <strong>{t('Still held', '지금 보유 중')}</strong>
                <small>
                  {count(held.shares)}
                  {value !== null && ` × ${cent((value / held.shares) * 100)}`}
                </small>
              </span>
              {value !== null && (
                <b className={tone(value - held.cost)}>{signedUsd(value - held.cost)}</b>
              )}
            </li>
          )}
        </ol>
      </section>

      <section>
        <h3>{t('Record', '기록 정보')}</h3>
        <dl className="record">
          <Figure name={t('Filled at', '체결 시각')} value={when(fill.at)} />
          <Figure name={t('Price checked at', '시세 확인 시각')} value={when(fill.quotedAt)} />
          <Figure name={t('Market number', '시장 번호')} value={fill.market} />
          {fill.model && <Figure name={t('Written by', '분석한 모델')} value={fill.model} />}
          <Figure name={t('Record number', '기록 번호')} value={fill.id} />
        </dl>
      </section>
    </article>
  );
}

export function Sources({ fill }: { fill: DuetFill }) {
  const list = (fill.sources ?? []).filter((s) => s.url.startsWith('https://'));
  if (!list.length) return null;
  return (
    <ul className="sources">
      {list.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  );
}
