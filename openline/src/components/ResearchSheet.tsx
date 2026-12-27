import { useEffect, useRef, useState } from 'react';
import { venues } from '../data/markets';
import { t } from '../i18n';
import { marketChance } from '../pricing';
import { steps } from '../research';
import type { Market, Side, StepId } from '../types';
import { Brief } from './Brief';
import { SidePicker } from './SidePicker';
import { StepAnswer } from './StepAnswer';

const sideReplies: Record<Side, string> = {
  yes: 'I lean Yes.',
  no: 'I lean No.',
  unsure: 'I’m not sure yet.',
};

type Turn = { kind: 'step'; id: StepId } | { kind: 'free'; text: string };

interface Props {
  market: Market;
  /** 카드의 질문을 눌러 열었을 때 먼저 답할 점검 */
  start?: StepId;
  tracked: boolean;
  requested: boolean;
  onTrack: () => void;
  onRequest: () => void;
  onClose: () => void;
}

export function ResearchSheet(props: Props) {
  const { market, start, tracked, requested, onTrack, onRequest, onClose } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  /** 고르기 전에는 추정치를 보여주지 않습니다. */
  const [side, setSide] = useState<Side | null>(null);
  const [turns, setTurns] = useState<Turn[]>(start ? [{ kind: 'step', id: start }] : []);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (side !== null) end.current?.scrollIntoView({ block: 'end' });
  }, [turns, side]);

  const done = new Set(turns.flatMap((turn) => (turn.kind === 'step' ? [turn.id] : [])));
  const remaining = steps.filter((step) => !done.has(step.id));
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      className="research"
      aria-labelledby="rq"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="sheet">
        <header>
          <div className="row">
            <button className="ghost" onClick={close}>
              {t('Close')}
            </button>
            <button className="ghost" aria-pressed={tracked} onClick={onTrack}>
              {t(tracked ? 'Tracking' : 'Track changes')}
            </button>
          </div>
          <h2 id="rq">{t(market.question)}</h2>
          <ul className="quotes">
            {venues.map((venue) => {
              const price = market.prices[venue];
              return (
                <li key={venue} className={venue.toLowerCase()}>
                  {t(venue)} <b>{price === null ? t('Not listed') : `${price}¢`}</b>
                </li>
              );
            })}
          </ul>
          {market.covered && (
            <ol
              className="progress"
              aria-label={t('{a} of {b} checks done', { a: done.size, b: steps.length })}
            >
              {steps.map((step) => (
                <li key={step.id} className={done.has(step.id) ? 'on' : ''}>
                  {t(step.label)}
                </li>
              ))}
            </ol>
          )}
        </header>

        {market.covered ? (
          <div className="talk">
            <div className="agent">
              <p>
                {t('Before I show you our estimate:')} <b>{t('which way do you lean?')}</b>
              </p>
              {side === null && <SidePicker market={market} onPick={setSide} />}
            </div>

            {side !== null && (
              <>
                <p className="me">{t(sideReplies[side])}</p>
                {!start && (
                  <div className="agent">
                    <p>
                      {t('Noted. The market is at {p}%. What would you like to check first?', {
                        p: marketChance(market),
                      })}
                    </p>
                  </div>
                )}
                {turns.map((turn, i) =>
                  turn.kind === 'step' ? (
                    <StepAnswer key={i} id={turn.id} market={market} side={side} />
                  ) : (
                    <div key={i} className="pair">
                      <p className="me">{turn.text}</p>
                      <div className="agent">
                        <p>
                          {t(
                            'This demo isn’t connected to a research agent yet, so I can’t answer typed questions. Only the suggested checks work for now.',
                          )}
                        </p>
                      </div>
                    </div>
                  ),
                )}
                {remaining.length > 0 ? (
                  <div className="agent">
                    {turns.length > 0 && <p>{t(remaining[0].nudge)}</p>}
                    <div className="chips next">
                      {remaining.map((step, i) => (
                        <button
                          key={step.id}
                          className={i === 0 && turns.length > 0 ? 'lead' : ''}
                          onClick={() => setTurns([...turns, { kind: 'step', id: step.id }])}
                        >
                          {t(step.ask)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Brief market={market} side={side} tracked={tracked} onTrack={onTrack} />
                )}
              </>
            )}
            <div ref={end} />
          </div>
        ) : (
          <div className="talk">
            <div className="agent">
              <p>
                <b>{t('How this settles')}</b>
              </p>
              <p>{t(market.rule.summary)}</p>
            </div>
            <div className="agent brief">
              <h3>{t('AI research doesn’t cover this question yet')}</h3>
              <p>
                {t(
                  'We add questions once our models have enough data to be useful. Your request helps us choose what comes next.',
                )}
              </p>
              <button className="primary" disabled={requested} onClick={onRequest}>
                {t(requested ? 'Requested' : 'Request coverage')}
              </button>
            </div>
          </div>
        )}

        {side !== null && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setTurns([...turns, { kind: 'free', text }]);
              setDraft('');
            }}
          >
            <input
              id="ask"
              aria-label={t('Ask about this question')}
              placeholder={t('Ask about this question')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="primary">{t('Ask')}</button>
          </form>
        )}
        <p className="fine">{t('Sample data. Research only, not financial advice.')}</p>
      </div>
    </dialog>
  );
}
