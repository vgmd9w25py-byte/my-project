import { useState } from 'react';
import { pct, releaseText } from '../check';
import { date, t, tr } from '../i18n';
import type { Position } from '../positions';
import { questions } from '../questions';
import { nowcast } from '../stats';

export function Positions({
  positions,
  onRecheck,
  onRemove,
}: {
  positions: Position[];
  onRecheck: (position: Position) => void;
  onRemove: (id: string) => void;
}) {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(positions, null, 2));
      setCopied(t('Copied', '복사했어요'));
    } catch {
      setCopied(t('Couldn’t copy', '복사하지 못했어요'));
    }
  };
  return (
    <main className="positions">
      <h1>{t('My positions', '내 포지션')}</h1>
      <p className="lead">
        {t(
          'Saved only in this browser. No one else can see them.',
          '이 브라우저에만 저장돼요. 다른 사람은 볼 수 없어요.',
        )}
      </p>
      {positions.length === 0 ? (
        <p className="empty">
          {t('No positions yet. ', '아직 없어요. ')}
          <a href="#research">{t('Pick a question', '질문 고르기')}</a>
        </p>
      ) : (
        <>
          <ul className="held">
            {positions.map((position) => {
              const question = questions.find((q) => q.id === position.question);
              const outcome = question?.outcomes.find((o) => o.id === position.outcome);
              if (!question || !outcome) return null;
              const now = nowcast(question.series);
              const moved = Math.abs(now - position.nowcast) >= 0.01;
              return (
                <li key={position.id}>
                  <div>
                    <a href={`#${question.id}`}>{tr(question.title)}</a>
                    <strong>
                      {tr(outcome.label)}:{' '}
                      {position.side === 'yes' ? t('Yes', '예') : t('No', '아니오')}{' '}
                      {position.price}¢
                    </strong>
                    {position.reason && <p>{position.reason}</p>}
                    <small>
                      {moved
                        ? t(
                            `The estimate moved from ${pct(position.nowcast, 2)} to ${pct(now, 2)} since you saved this.`,
                            `저장한 뒤 추정치가 ${pct(position.nowcast, 2)}에서 ${pct(now, 2)}로 바뀌었어요.`,
                          )
                        : t(
                            `The estimate hasn’t changed since ${date(position.savedAt.slice(0, 10))}.`,
                            `${date(position.savedAt.slice(0, 10))} 이후 추정치는 그대로예요.`,
                          )}{' '}
                      {releaseText(question)}
                    </small>
                  </div>
                  <div className="actions">
                    <button onClick={() => onRecheck(position)}>
                      {t('Check again', '다시 점검')}
                    </button>
                    <button onClick={() => onRemove(position.id)}>{t('Delete', '삭제')}</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p>
            <button className="plain" onClick={copy}>
              {t('Copy my data', '내 데이터 복사')}
            </button>{' '}
            <span role="status">{copied}</span>
          </p>
        </>
      )}
    </main>
  );
}
