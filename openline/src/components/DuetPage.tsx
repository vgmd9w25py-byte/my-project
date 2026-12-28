import { useDuet, type DuetFill } from '../account';
import { ago, cent, count, percent, signedUsd, tone, usd, when } from '../format';
import { t } from '../i18n';
import { quoteKey } from '../market';
import { keyOf, START } from '../trade';
import { venueName } from '../venues';
import { Spark } from './Icon';
import { Figure, kindName, useWalletValue, Whose } from './Portfolio';

/** 듀엣이 무엇에, 왜, 얼마를 넣었고 얼마를 벌거나 잃었는지. 보기만 하는 화면입니다. */
export function DuetPage() {
  const { fills, marks, state } = useDuet();
  const last = marks.at(-1);
  const w = useWalletValue(fills, last?.quotes);
  const newest = [...fills].sort((a, b) => b.at.localeCompare(a.at));
  const opens = newest.filter((f) => f.kind === 'open');
  const done = newest.filter((f) => w.results.has(f.id));
  const settled = done.filter((f) => f.kind === 'settle');
  const right = settled.filter((f) => f.price === 100).length;
  const put = opens.reduce((sum, f) => sum + (f.shares * f.price) / 100 + f.fee, 0);
  const curve = [START, ...marks.map((m) => m.total), w.total];
  const whyOf = (key: string) => opens.filter((f) => keyOf(f) === key);
  const priced = w.holdings
    .map((h) => w.quotes[quoteKey(h.venue, h.market)]?.at)
    .filter(Boolean)
    .sort()[0];

  return (
    <main className="home portfolio">
      <h1>{t('Portfolio', '투자내역')}</h1>
      <Whose duet />
      {state === 'failed' && (
        <p className="caution" role="alert">
          {t(
            'Can’t load Duet’s records. Reload to try again.',
            '듀엣의 기록을 불러오지 못했어요. 새로고침해 주세요.',
          )}
        </p>
      )}
      {!fills.length ? (
        state !== 'failed' && (
          <p className="empty">
            {state === 'loading'
              ? t('Loading Duet’s records…', '듀엣의 기록을 불러오는 중이에요…')
              : state === 'none'
                ? t(
                    'Duet’s records are only on the claude.ai page.',
                    '듀엣의 기록은 claude.ai 페이지에서만 볼 수 있어요.',
                  )
                : t(
                    'Duet hasn’t invested yet. Its picks and reasons will show up here.',
                    '듀엣이 아직 투자하지 않았어요. 투자하면 이유와 수익률이 여기에 나와요.',
                  )}
          </p>
        )
      ) : (
        <>
          <section className="summary">
            <div className="lead">
              <span>{t('Return', '수익률')}</span>
              <strong className={tone(w.profit)}>{percent(w.profit / START)}</strong>
              <small>
                {t(
                  `${signedUsd(w.profit)} on ${usd(START, 0)} of play money`,
                  `가상 자금 ${usd(START, 0)}에서 ${signedUsd(w.profit)}`,
                )}
              </small>
              {curve.length > 3 && <Spark values={curve} />}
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
                name={t('Return on money invested', '투자한 돈 대비')}
                value={put ? percent(w.profit / put) : '–'}
                tone={tone(w.profit)}
              />
              <Figure
                name={t('Right so far', '결과가 나온 투자')}
                value={
                  settled.length
                    ? t(`${right} of ${settled.length}`, `${settled.length}번 중 ${right}번 맞음`)
                    : t('None yet', '아직 없음')
                }
              />
              <Figure name={t('Cash', '남은 현금')} value={usd(w.cash)} />
              <Figure name={t('Fees paid', '낸 수수료')} value={usd(w.fees)} />
            </dl>
          </section>
          {priced && (
            <p className="fine">
              {t(
                `Holdings valued at prices from ${ago(priced)}.`,
                `보유분은 ${ago(priced)} 시세로 계산했어요.`,
              )}
              {settled.length < 20 &&
                t(
                  ' Too few results yet to tell skill from luck.',
                  ' 아직 결과가 적어 실력인지 운인지는 알 수 없어요.',
                )}
            </p>
          )}

          <section>
            <h2>{t(`Holding ${w.holdings.length}`, `보유 중 ${w.holdings.length}`)}</h2>
            {w.holdings.length === 0 && (
              <p className="empty">{t('Nothing held.', '보유 중인 투자가 없어요.')}</p>
            )}
            <ul className="holdings">
              {w.holdings.map((h) => {
                const value = w.values.get(h.key) ?? null;
                const profit = value === null ? null : value - h.cost;
                const why = whyOf(h.key);
                return (
                  <li key={h.key}>
                    <a href={`#m-${h.event}`}>
                      <small>
                        {h.title} · {venueName[h.venue]}
                      </small>
                      <strong>{h.name}</strong>
                    </a>
                    <div className="result">
                      {profit === null ? (
                        <small>{t('No price', '시세 없음')}</small>
                      ) : (
                        <>
                          <b className={tone(profit)}>{percent(profit / h.cost)}</b>
                          <small className={tone(profit)}>{signedUsd(profit)}</small>
                        </>
                      )}
                    </div>
                    <dl>
                      <Figure name={t('Put in', '넣은 금액')} value={usd(h.cost)} />
                      <Figure
                        name={t('Value', '평가금액')}
                        value={value === null ? '–' : usd(value)}
                      />
                      <Figure name={t('If right', '맞으면 받는 금액')} value={usd(h.shares)} />
                      <Figure
                        name={t('Avg cost', '평균 단가')}
                        value={cent((h.cost / h.shares) * 100)}
                      />
                      <Figure
                        name={t('Now', '현재 단가')}
                        value={value === null ? '–' : cent((value / h.shares) * 100)}
                      />
                      <Figure
                        name={t('Duet’s estimate', '듀엣이 본 확률')}
                        value={why[0]?.chance === undefined ? '–' : `${why[0].chance}%`}
                      />
                    </dl>
                    {why[0]?.chance !== undefined && (
                      <p className="edge">
                        {t(
                          `Breaks even at ${((h.cost / h.shares) * 100).toFixed(1)}%. Duet put the chance at ${why[0].chance}%.`,
                          `${((h.cost / h.shares) * 100).toFixed(1)}%만 넘으면 이익인데, 듀엣은 ${why[0].chance}%로 봤어요.`,
                        )}
                      </p>
                    )}
                    <Why fill={why[0]} />
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h2>{t('Every trade', '투자 기록')}</h2>
            <ul className="history duet">
              {newest.map((f) => {
                const result = w.results.get(f.id);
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
                      <Why fill={f} folded />
                    </span>
                    <span className="result">
                      {result ? (
                        <>
                          <b className={tone(result.profit)}>
                            {percent(result.profit / result.cost)}
                          </b>
                          <small className={tone(result.profit)}>{signedUsd(result.profit)}</small>
                        </>
                      ) : (
                        <b>{usd(-((f.shares * f.price) / 100 + f.fee))}</b>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <p className="fine">
            {t(
              'Play money. An AI wrote these reasons and estimates, and they can be wrong. Not investment advice.',
              '가상 자금이에요. 이유와 확률은 AI가 적은 것이라 틀릴 수 있어요. 조사용, 투자 조언 아님.',
            )}
          </p>
        </>
      )}
    </main>
  );
}

function Why({ fill, folded = false }: { fill?: DuetFill; folded?: boolean }) {
  if (!fill?.reason) return null;
  return (
    <details className="why" open={!folded}>
      <summary>
        {fill.kind === 'close'
          ? t('Why it closed', '정리한 이유')
          : t('Why it invested', '투자한 이유')}
      </summary>
      <p className="rule-text">{fill.reason}</p>
      {!!fill.sources?.length && (
        <ul>
          {fill.sources
            .filter((s) => s.url.startsWith('https://'))
            .map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
        </ul>
      )}
      <small>{[when(fill.at), fill.model].filter(Boolean).join(' · ')}</small>
    </details>
  );
}
