import { releaseText, type Fact } from '../check';
import { date, t, tr, type Text } from '../i18n';
import { sideName } from './Ticket';

/** 근거 하나 = 카드 하나. 숫자를 먼저 보여 줍니다. */
export function FactCards({ facts }: { facts: Fact[] }) {
  return (
    <ul className="info">
      {facts.map((fact) => (
        <li key={fact.text}>
          <span className="name">{fact.name}</span>
          <strong>{fact.figure}</strong>
          <span className={`leans ${fact.favours}`}>
            {t(`Points to ${sideName(fact.favours)}`, `‘${sideName(fact.favours)}’ 쪽`)}
          </span>
          <small>
            {fact.source}, {date(fact.date, true)}
          </small>
        </li>
      ))}
    </ul>
  );
}

export function RuleCards({ question }: { question: { at: string; settles: Text; trap: Text } }) {
  return (
    <ul className="info text">
      <li>
        <h3>{t('What counts', '기준')}</h3>
        <p>{tr(question.settles)}</p>
      </li>
      <li>
        <h3>{t('Easy to miss', '놓치기 쉬운 점')}</h3>
        <p>{tr(question.trap)}</p>
      </li>
      <li>
        <h3>{t('When', '일정')}</h3>
        <strong>{date(question.at.slice(0, 10), true)}</strong>
        <p>{releaseText(question)}</p>
      </li>
    </ul>
  );
}
