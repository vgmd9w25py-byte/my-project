import { useState } from 'react';
import { t } from '../i18n';
import { answer, steps } from '../research';
import type { Market, StepId } from '../types';
import { Scale } from './Scale';

export function StepAnswer({ id, market, view }: { id: StepId; market: Market; view: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { text, warning, showScale, evidence, scenarios } = answer(id, market, view);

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
        {showScale && <Scale market={market} view={view} />}
        {evidence && (
          <ul className="evidence">
            {evidence.map((item) => (
              <li key={item.text}>
                {t(item.text)}
                <small>{t(item.source)}</small>
              </li>
            ))}
          </ul>
        )}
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
            <Scale
              market={market}
              view={view}
              shift={picked === null ? 0 : scenarios[picked].delta}
            />
          </>
        )}
      </div>
    </>
  );
}
