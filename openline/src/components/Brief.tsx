import { useState } from 'react';
import { t } from '../i18n';
import { answer, steps } from '../research';
import type { Decision, Market, Side } from '../types';
import { Scale } from './Scale';
import { VerdictMark } from './VerdictMark';

const decisions: { id: Decision; label: string; reply: string }[] = [
  {
    id: 'confident',
    label: 'I feel sure',
    reply: 'Good. You’ve now checked it from five angles. The decision stays yours.',
  },
  {
    id: 'explore',
    label: 'I want to look further',
    reply:
      'Start with anything marked Caution above. Tracking this question keeps it easy to find.',
  },
  {
    id: 'pass',
    label: 'I’ll pass',
    reply: 'Passing is a good result too. You found out before deciding, not after.',
  },
];

interface Props {
  market: Market;
  side: Side;
  tracked: boolean;
  onTrack: () => void;
}

/** 다섯 점검의 요약과 마지막 선택. 퍼센트 입력은 선택 사항입니다. */
export function Brief({ market, side, tracked, onTrack }: Props) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const [guess, setGuess] = useState(50);
  const [view, setView] = useState<number | null>(null);
  const results = steps.map((step) => ({ step, ...answer(step.id, market, side) }));
  const cautions = results.filter((result) => result.verdict === 'caution').length;

  return (
    <>
      <div className="agent brief">
        <h3>{t('Your brief is ready')}</h3>
        <p>
          {t('{a} checked, {b} to be careful about.', {
            a: results.length - cautions,
            b: cautions,
          })}
        </p>
        <ul className="summary">
          {results.map(({ step, verdict, reason }) => (
            <li key={step.id}>
              <VerdictMark verdict={verdict} />
              <span>
                <strong>{t(step.label)}</strong>
                {reason}
              </span>
            </li>
          ))}
        </ul>
        <p>
          <b>{t('Where does that leave you?')}</b>
        </p>
        <div className="chips decide">
          {decisions.map(({ id, label }) => (
            <button key={id} aria-pressed={decision === id} onClick={() => setDecision(id)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      {decision && (
        <div className="agent" role="status">
          <p>{t(decisions.find(({ id }) => id === decision)!.reply)}</p>
          {decision !== 'pass' && (
            <button className="primary" disabled={tracked} onClick={onTrack}>
              {t(tracked ? 'You’re tracking this question' : 'Track this question')}
            </button>
          )}
          {view === null ? (
            <details className="guess">
              <summary>{t('Add your own percentage (optional)')}</summary>
              <label htmlFor="guess">
                {t('Your estimate')} <output>{guess}%</output>
              </label>
              <input
                id="guess"
                type="range"
                min={1}
                max={99}
                value={guess}
                onChange={(e) => setGuess(+e.target.value)}
              />
              <button className="primary" onClick={() => setView(guess)}>
                {t('Compare {n}%', { n: guess })}
              </button>
            </details>
          ) : (
            <Scale market={market} view={view} />
          )}
        </div>
      )}
    </>
  );
}
