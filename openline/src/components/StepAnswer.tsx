import { useState } from 'react';
import { t } from '../i18n';
import { answer, steps } from '../research';
import type { Market, Side, StepId } from '../types';
import { Scale } from './Scale';
import { VerdictMark } from './VerdictMark';

export function StepAnswer({ id, market, side }: { id: StepId; market: Market; side: Side }) {
  const [picked, setPicked] = useState<number | null>(null);
  const result = answer(id, market, side);
  const { text, warning, showScale, evidence, scenarios } = result;

  return (
    <>
      <p className="me">{t(steps.find((step) => step.id === id)!.ask)}</p>
      <div className="agent">
        <p>{text}</p>
        {warning && (
          <p className="warn">
            <b>{t('Easy to miss')}</b>
            {warning}
          </p>
        )}
        {showScale && <Scale market={market} />}
        {evidence?.map(({ title, items }) => (
          <div key={title ?? 'other'}>
            {title && <h3>{title}</h3>}
            <ul className="evidence">
              {items.map((item) => (
                <li key={item.text}>
                  {t(item.text)}
                  <small>{t(item.source)}</small>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {scenarios && (
          <>
            <div className="chips">
              {scenarios.map((scenario, i) => (
                <button
                  key={scenario.label}
                  aria-pressed={picked === i}
                  onClick={() => setPicked(picked === i ? null : i)}
                >
                  {t(scenario.label)}
                </button>
              ))}
            </div>
            <Scale market={market} shift={picked === null ? 0 : scenarios[picked].delta} />
          </>
        )}
        <p className="verdict">
          <VerdictMark verdict={result.verdict} />
          {result.reason}
        </p>
      </div>
    </>
  );
}
