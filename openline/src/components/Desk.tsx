import { useState } from 'react';
import { facts, pct, type Fact, type Side } from '../check';
import {
  answer,
  asks,
  changeText,
  deskRange,
  opinion,
  trackRecord,
  type Ask,
  type AskId,
} from '../desk';
import { date, t, tr } from '../i18n';
import type { Outcome, Question } from '../questions';
import { Needs } from './Help';
import type { Need } from './Ticket';

/** 이벤트 담당의 의견. 우세한 쪽 근거와 반대 근거를 같은 크기로 보여 줍니다. */
export function Desk({
  question,
  outcome,
  onNeed,
}: {
  question: Question;
  outcome: Outcome;
  onNeed: (need: Need) => void;
}) {
  const view = opinion(question);
  const yes = deskRange(question, outcome);
  if (!yes) return null;
  const side: Side = yes.low + yes.high > 100 ? 'yes' : 'no';
  const all = facts(question, outcome);
  const strongest = (favours: Side) => all.find((fact) => fact.favours === favours);
  const past = trackRecord(question.series);
  return (
    <section className="desk">
      <header>
        <h2>{t('Inflation desk', '물가 담당')}</h2>
        <span className="tag">{t('Experimental', '실험 중')}</span>
      </header>
      <p className="view">{view.headline}</p>
      <p>{view.detail}</p>
      <div className="pair">
        <Reason
          title={t(
            `Why ${side === 'yes' ? 'Yes' : 'No'} on “${tr(outcome.label)}”`,
            `‘${tr(outcome.label)}’가 ‘${side === 'yes' ? '예’인' : '아니오’인'} 이유`,
          )}
          fact={strongest(side)}
        />
        <Reason
          title={t('Why that could be wrong', '틀릴 수 있는 이유')}
          fact={strongest(side === 'yes' ? 'no' : 'yes')}
        />
      </div>
      <div className="start">
        <h3>{t('How can I help?', '무엇을 도와드릴까요?')}</h3>
        <Needs onPick={onNeed} />
      </div>
      <small>{changeText(question.series, question.month)}</small>
      <details className="record">
        <summary>
          {t(
            `How this did over ${past.months} past months`,
            `과거 ${past.months}개월로 시험한 성적`,
          )}
        </summary>
        <p>
          {t(
            `We replayed every month since ${date(past.since, true)} using only what was public at this stage. If the method works, the two numbers in each row should be close.`,
            `${date(past.since, true)}부터 매달, 같은 시점에 공개된 자료만으로 다시 계산했어요. 두 숫자가 가까울수록 믿을 만해요.`,
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('We said', '저희가 말한 확률')}</th>
              <th scope="col">{t('It happened', '실제로 맞은 비율')}</th>
              <th scope="col">{t('Times', '횟수')}</th>
            </tr>
          </thead>
          <tbody>
            {past.buckets.map((b) => (
              <tr key={b.from}>
                <td>{pct(b.said, 0)}</td>
                <td>{pct(b.happened, 0)}</td>
                <td>{b.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {t(
            `Error score ${past.score.toFixed(2)}. Always saying 50% scores 0.25, and working from last month’s figure scores ${past.simple.toFixed(2)}. Lower is better.`,
            `오차 점수는 ${past.score.toFixed(2)}예요. 항상 50%라고 하면 0.25, 지난달 수치로만 계산하면 ${past.simple.toFixed(2)}예요. 낮을수록 좋아요.`,
          )}
        </p>
        <p>
          {t(
            'This was not compared with market prices, and past results don’t guarantee the next one.',
            '시장 가격과 비교한 성적은 아니에요. 과거 성적이 다음 결과를 보장하지 않아요.',
          )}
        </p>
      </details>
    </section>
  );
}

function Reason({ title, fact }: { title: string; fact?: Fact }) {
  return (
    <div>
      <h3>{title}</h3>
      {fact ? (
        <p>
          {fact.text}
          <small>
            {fact.source}, {date(fact.date, true)}
          </small>
        </p>
      ) : (
        <p>{t('Nothing in our sources', '저희 자료에는 없어요')}</p>
      )}
    </div>
  );
}

/** 점검 줄 안에서 이어지는 질문. 답은 누른 자리 바로 아래에 펼쳐집니다. */
export function Asks({
  line,
  question,
  outcome,
  side,
  price,
}: {
  line: Ask['line'];
  question: Question;
  outcome: Outcome;
  side: Side;
  price: number | null;
}) {
  const [open, setOpen] = useState<AskId | null>(null);
  const list = asks(question, side).filter((ask) => ask.line === line);
  if (!list.length || !('above' in outcome)) return null;
  return (
    <div className="asks">
      {list.map((ask) => {
        const reply = open === ask.id && answer(ask.id, question, outcome.above, side, price);
        return (
          <div key={ask.id}>
            <button
              aria-expanded={open === ask.id}
              onClick={() => setOpen(open === ask.id ? null : ask.id)}
            >
              <span>{ask.text}</span>
              {ask.tier === 'premium' && <em>{t('Premium', '프리미엄')}</em>}
            </button>
            {reply && (
              <div className="answer">
                <p>{reply.text}</p>
                {reply.scale && (
                  <div className="scale" aria-hidden="true">
                    <i>
                      <b
                        style={{
                          left: `${reply.scale.range.low}%`,
                          right: `${100 - reply.scale.range.high}%`,
                        }}
                      />
                      {reply.scale.price !== null && (
                        <u style={{ left: `${reply.scale.price}%` }} />
                      )}
                    </i>
                    <span>0¢</span>
                    {reply.scale.price !== null && (
                      <span>
                        {t(`You: ${reply.scale.price}¢`, `내 가격 ${reply.scale.price}¢`)}
                      </span>
                    )}
                    <span>100¢</span>
                  </div>
                )}
                {!!reply.rows?.length && (
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{t('Month', '월')}</th>
                        <th scope="col">{t('Estimate then', '당시 추정')}</th>
                        <th scope="col">{t('Official', '공식')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reply.rows.map((row) => (
                        <tr key={row.month}>
                          <td>{date(row.month, true)}</td>
                          <td>{pct(row.estimate, 2)}</td>
                          <td>{pct(row.actual, 2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
