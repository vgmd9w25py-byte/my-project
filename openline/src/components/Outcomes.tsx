import { outcomeRecord, type Side } from '../check';
import { deskRange, rangeText } from '../desk';
import { t, tr } from '../i18n';
import type { Outcome, Question } from '../questions';

/** 결과 목록. 시험한 질문은 확률 범위를, 나머지는 과거 개월 수를 보여 줍니다. */
export function Outcomes({
  question,
  outcomes = question.outcomes,
  selected,
  onPick,
}: {
  question: Question;
  outcomes?: Outcome[];
  selected?: { outcome: string; side: Side | null };
  onPick: (outcome: string, side: Side) => void;
}) {
  return (
    <ul className="outcomes">
      {outcomes.map((outcome) => {
        const past = outcomeRecord(question, outcome);
        const chance = deskRange(question, outcome);
        const active = selected?.outcome === outcome.id;
        return (
          <li key={outcome.id} className={active ? 'active' : undefined}>
            <div className="outcome">
              <strong>{tr(outcome.label)}</strong>
              {chance && (
                <span className="past range">
                  <i>
                    <b
                      style={{
                        marginLeft: `${chance.low}%`,
                        width: `${chance.high - chance.low}%`,
                      }}
                    />
                  </i>
                  {rangeText(chance)}
                </span>
              )}
              {past && !chance && (
                <span className="past">
                  <i>
                    <b style={{ width: `${(past.hits / past.total) * 100}%` }} />
                  </i>
                  {t(
                    `${past.hits} of ${past.total} months`,
                    `${past.total}개월 중 ${past.hits}개월`,
                  )}
                </span>
              )}
            </div>
            {(['yes', 'no'] as const).map((side) => (
              <button
                key={side}
                className={`side ${side}`}
                aria-pressed={active && selected?.side === side}
                aria-label={`${tr(outcome.label)}: ${side === 'yes' ? t('Yes', '예') : t('No', '아니오')}`}
                onClick={() => onPick(outcome.id, side)}
              >
                {side === 'yes' ? t('Yes', '예') : t('No', '아니오')}
              </button>
            ))}
          </li>
        );
      })}
    </ul>
  );
}
