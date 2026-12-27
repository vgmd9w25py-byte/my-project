import { useRef } from 'react';
import { facts, pct, releaseText, SOURCE_URL, type Side } from '../check';
import { date, t, tr } from '../i18n';
import type { Position } from '../positions';
import type { Question } from '../questions';
import { actuals, asOf } from '../stats';
import { Chart } from './Chart';
import { Desk } from './Desk';
import { Help } from './Help';
import { Star, Stats } from './Home';
import { Outcomes } from './Outcomes';
import { emptyDraft, Facts, Ticket, type Draft, type Need } from './Ticket';

export function QuestionPage({
  question,
  draft,
  sheet,
  watched,
  positions,
  onRecheck,
  onSheet,
  onDraft,
  onSave,
  onWatch,
}: {
  question: Question;
  draft: Draft;
  /** 좁은 화면에서 점검창이 열려 있는지 */
  sheet: boolean;
  watched: boolean;
  /** 이 질문에 저장해 둔 포지션 */
  positions: Position[];
  onRecheck: (position: Position) => void;
  onSheet: (open: boolean) => void;
  onDraft: (change: Partial<Draft>) => void;
  onSave: () => void;
  onWatch: (on?: boolean) => void;
}) {
  const openButton = useRef<HTMLButtonElement>(null);
  const outcome = question.outcomes.find((o) => o.id === draft.outcome)!;
  const evidence = facts(question, outcome);
  const pick = (id: string, side: Side) => {
    onDraft({
      outcome: id,
      side,
      decision: null,
      ...(question.desk && !draft.checked && { need: 'price' as const }),
      ...(id !== draft.outcome && { price: '', checked: false }),
    });
    onSheet(true);
  };
  const start = (need: Need | null) =>
    onDraft({ ...emptyDraft(draft.outcome), need, rulesRead: draft.rulesRead });
  const close = () => {
    onSheet(false);
    openButton.current?.focus();
  };

  return (
    <main className="question">
      <div className="body">
        <a className="back" href="#home">
          {t('All questions', '전체 질문')}
        </a>
        <header className="title">
          <div>
            <h1>{tr(question.title)}</h1>
            <p>
              {date(question.at.slice(0, 10), true)} · {releaseText(question)}
            </p>
          </div>
          <Star on={watched} onClick={() => onWatch()} />
        </header>
        <Stats question={question} />
        <Chart
          series={question.series}
          line={'above' in outcome ? outcome.above : null}
          band={question.desk}
        />
        <Desk
          question={question}
          outcome={outcome}
          onNeed={(need) => {
            start(need);
            onSheet(true);
          }}
        />

        <section>
          <h2>{t('Outcomes', '결과')}</h2>
          <Outcomes question={question} selected={draft} onPick={pick} />
          {'above' in outcome && (
            <p className="fine">
              {question.desk
                ? t(
                    'Ranges are our own experimental calculation, not market prices.',
                    '범위는 저희가 실험 중인 계산이에요. 시장 가격이 아니에요.',
                  )
                : t(
                    'Month counts show how often each result would have happened if past misses or moves repeated. They are not market prices or forecasts.',
                    '개월 수는 과거의 오차나 변화가 되풀이됐다면 그 결과가 나왔을 달의 수예요. 시장 가격이나 예측이 아니에요.',
                  )}
            </p>
          )}
        </section>

        <section>
          <h2>
            {t('Evidence', '근거')}: {tr(outcome.label)}
          </h2>
          <div className="evidence">
            {(['yes', 'no'] as const).map((side) => {
              const list = evidence.filter((fact) => fact.favours === side);
              return (
                <div key={side}>
                  <h3 className={side}>
                    {side === 'yes'
                      ? t('Points to Yes', '‘예’ 쪽')
                      : t('Points to No', '‘아니오’ 쪽')}
                  </h3>
                  {list.length ? (
                    <Facts facts={list} />
                  ) : (
                    <p className="none">{t('Nothing in our sources', '저희 자료에는 없어요')}</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="fine">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              {t('Source: Cleveland Fed', '출처: 클리블랜드 연은')}
            </a>
            {t(`, data as of ${date(asOf, true)}`, `, ${date(asOf, true)} 기준`)}
          </p>
        </section>

        <section className="rules">
          <h2>{t('How it’s decided', '결과가 정해지는 방식')}</h2>
          <p>{tr(question.settles)}</p>
          <p>{tr(question.trap)}</p>
          <p>
            {t(
              'Your contract’s own rules always come first.',
              '항상 이용하는 계약의 규칙이 우선이에요.',
            )}
          </p>
        </section>

        <details className="history">
          <summary>{t('Past figures', '과거 수치')}</summary>
          <table>
            <tbody>
              {actuals(question.series)
                .slice(-36)
                .reverse()
                .map(({ month, value }) => (
                  <tr key={month}>
                    <th scope="row">{date(month, true)}</th>
                    <td>{pct(value)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      </div>

      <div className={`slot${sheet ? ' open' : ''}`}>
        <button className="scrim" tabIndex={-1} aria-hidden="true" onClick={close} />
        <aside
          aria-label={question.desk ? t('Inflation desk', '물가 담당') : t('Check', '점검')}
          onKeyDown={(e) => e.key === 'Escape' && close()}
        >
          <button className="close" onClick={close}>
            {t('Close', '닫기')}
          </button>
          {question.desk ? (
            <Help
              question={question}
              draft={draft}
              positions={positions}
              onChange={onDraft}
              onNeed={start}
              onOpenPosition={onRecheck}
              onSave={onSave}
              onWatch={() => onWatch(true)}
            />
          ) : (
            <Ticket
              question={question}
              draft={draft}
              onChange={onDraft}
              onSave={onSave}
              onWatch={() => onWatch(true)}
            />
          )}
        </aside>
      </div>
      <div className="bar">
        <button ref={openButton} className="primary" onClick={() => onSheet(true)}>
          {question.desk ? (
            t('Get help from the inflation desk', '물가 담당에게 도움받기')
          ) : (
            <>
              {t('Check', '점검하기')}: {tr(outcome.label)}
            </>
          )}
        </button>
      </div>
    </main>
  );
}
